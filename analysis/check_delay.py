"""Check that each recorded block really had the added hand delay it says (plan §7.3, §12 M4: target +- 2 ms).

    python analysis/check_delay.py data/pilot/<session>      -> table + <session>/delay_check.csv
    python analysis/check_delay.py data/P3                   every session of P3
    python analysis/check_delay.py data/pilot/<s> -o x.csv   one output file

Per block (frames.jsonl + trials.jsonl):
  1. t - tq      the delay the frame loop asked the delay line for (plan §7.3). Must equal delayMs on
                 every frame; it only shows the setting, so it cannot catch a broken delay line.
  2. measured    the time shift L that best maps the real hand onto the shown hand,
                 shown(t) ~ raw(t - L), searched in 0.5 ms steps over the frames where the hand moves.
                 This is measured from the positions themselves: target delayMs +- TOL_MS.
  3. replay      how far (mm) the shown hand is from what the delay line could show: the real hand at tq,
                 from the samples recorded up to that frame (replay_expected). Should be ~0 (0.1 mm
                 rounding of the record) except while the delay line was still filling. While tracking
                 is lost the line holds the newest sample (js/delay.js), and so does the replay.
  4. grips       for every trial: tGrabDelayed - tGrabRaw in [delayMs, delayMs + one frame).
  5. frames      mean frame interval and rate, frames later than 1.5 x the median interval (dropped),
                 frames without tracking (raw hand invalid).
Only the ADDED delay is checked. The headset's own motion-to-photon latency is the same in every
condition; results are reported as "added delay" (plan §6.1, limitations).
"""
import argparse
import csv
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import load_session, session_dirs  # noqa: E402

TOL_MS = 2.0             # plan §12: measured delay within the target +- 2 ms
STEP_MS = 0.5            # search step of the measured delay
MAX_LAG_MS = 300.0
MOVE_SPEED = 0.05        # m/s: frames used for the lag search (a still hand says nothing about lag)
MIN_MOVING = 30          # frames needed for a measured delay
REPLAY_MM = 1.0          # replay error allowed (record rounding is 0.1 mm)
DROP_FACTOR = 1.5        # a frame interval above 1.5 x the median counts as a dropped frame
EDGE_MS = 0.05           # rounding margin of the grip check (times recorded to 0.01 ms)


def interp3(t, p, tx):
    """Positions p (n, 3) at times t, linearly interpolated at times tx; NaN outside or across gaps."""
    out = np.full((len(tx), 3), np.nan)
    ok = ~np.isnan(p).any(axis=1)
    if ok.sum() < 2:
        return out
    tt, pp = t[ok], p[ok]
    inside = (tx >= tt[0]) & (tx <= tt[-1])
    for k in range(3):
        out[inside, k] = np.interp(tx[inside], tt, pp[:, k])
    return out


def replay_expected(t, raw, tq):
    """What the delay line can show at each frame (js/delay.js sample()): the real hand at tq, from the
    valid samples recorded up to that frame only. Past the newest such sample (tracking lost, or Δ = 0)
    it holds the newest; before the oldest it shows the oldest; NaN before any valid sample.
    Returns (positions (n, 3), held (n,) bool: frames that showed a held sample while tracking was lost)."""
    n = len(t)
    out, held = np.full((n, 3), np.nan), np.zeros(n, bool)
    ok = ~np.isnan(raw).any(axis=1)
    if not ok.any():
        return out, held
    vt, vp = t[ok], raw[ok]
    newest = np.searchsorted(vt, t, side="right") - 1      # newest valid sample at or before each frame
    has = newest >= 0
    nt = vt[np.clip(newest, 0, None)]
    hold = has & (tq >= nt)
    out[hold] = vp[newest[hold]]
    held = hold & (tq > nt) & ~ok                           # the frame itself untracked: a real hold
    early = has & ~hold & (tq < vt[0])
    out[early] = vp[0]
    inner = has & ~hold & ~early
    for k in range(3):
        out[inner, k] = np.interp(tq[inner], vt, vp[:, k])   # both neighbours are at or before newest
    return out, held


def measured_lag(t, raw, shown):
    """Shift L (ms) minimizing the mean distance between shown(t) and raw(t - L) over moving frames.
    Returns (L, mean error at L in mm, frames used) or (None, None, n) when the hand hardly moved."""
    ok = ~np.isnan(raw).any(axis=1) & ~np.isnan(shown).any(axis=1)
    v = np.full(len(t), np.nan)
    if len(t) >= 3:
        v[1:-1] = np.linalg.norm(raw[2:] - raw[:-2], axis=1) / ((t[2:] - t[:-2]) / 1000.0)
    use = ok & (np.nan_to_num(v) > MOVE_SPEED)
    use &= t >= t[0] + MAX_LAG_MS                     # skip the start, where the delay line was filling
    n = int(use.sum())
    if n < MIN_MOVING:
        return None, None, n
    lags = np.arange(0.0, MAX_LAG_MS + STEP_MS / 2, STEP_MS)
    errs = np.array([np.nanmean(np.linalg.norm(shown[use] - interp3(t, raw, t[use] - L), axis=1)) for L in lags])
    i = int(np.nanargmin(errs))
    return float(lags[i]), float(errs[i] * 1000), n


def check_block(fr, trials, delay):
    """One block -> dict of the five checks (see the module text) and ok flags."""
    t, raw, shown, tq = fr["t"], fr["raw"], fr["shown"], fr["tq"]
    r = {"frames": len(t), "delayMs": delay}
    lag_set = t - tq
    r["tq_mean"], r["tq_min"], r["tq_max"] = float(np.nanmean(lag_set)), float(np.nanmin(lag_set)), float(np.nanmax(lag_set))
    r["tq_ok"] = bool(np.nanmax(np.abs(lag_set - delay)) <= 0.05)

    L, e, n = measured_lag(t, raw, shown)
    r["measured_ms"], r["measured_err_mm"], r["moving_frames"] = L, e, n
    r["measured_ok"] = None if L is None else abs(L - delay) <= TOL_MS

    settled = t >= t[0] + delay + 1e-6 if len(t) else np.zeros(0, bool)
    expect, held = replay_expected(t, raw, tq)
    r["held_frames"] = int(held.sum())
    rep = np.linalg.norm(shown - expect, axis=1) * 1000
    rep = rep[settled & ~np.isnan(rep)]
    r["replay_max_mm"] = float(rep.max()) if len(rep) else None
    r["replay_ok"] = None if not len(rep) else bool(rep.max() <= REPLAY_MM)

    dt = np.diff(t)
    med = float(np.median(dt)) if len(dt) else float("nan")
    r["frame_ms"] = float(dt.mean()) if len(dt) else None
    r["frame_hz"] = 1000.0 / med if len(dt) else None
    r["dropped_pct"] = float(100 * np.mean(dt > DROP_FACTOR * med)) if len(dt) else None
    r["track_loss_pct"] = float(100 * np.mean(np.isnan(raw).any(axis=1))) if len(t) else None

    g = [(x["tGrabDelayed"] - x["tGrabRaw"]) for x in trials
         if x.get("tGrabDelayed") is not None and x.get("tGrabRaw") is not None]
    frame = med if len(dt) else 1000 / 72
    r["grips"] = len(g)
    r["grip_lag_min"] = float(min(g)) if g else None
    r["grip_lag_max"] = float(max(g)) if g else None
    # frame times are recorded to 0.01 ms, so the bounds get EDGE_MS: with 100 ms at 90 Hz (exactly 9 frames)
    # a press could land on delay + one frame by rounding
    r["grip_ok"] = None if not g else all(delay - EDGE_MS <= x <= delay + frame + EDGE_MS for x in g)
    flags = [r[k] for k in ("tq_ok", "measured_ok", "replay_ok", "grip_ok") if r[k] is not None]
    r["ok"] = bool(flags) and all(flags) and r["measured_ok"] is not None
    return r


def session_checks(path):
    s = load_session(path)
    meta = s["meta"]
    out = []
    starts = {b["block"]: b for b in s["blocks"] if b.get("type") == "block_start"}
    for b, fr in sorted(s["frames"].items()):
        st = starts.get(b, {})
        recs = [x for x in s["trials"] if x.get("block") == b]
        delay = st.get("delayMs")
        if delay is None:
            delay = recs[0]["delayMs"] if recs else float(np.nanmedian(fr["t"] - fr["tq"]))
        r = check_block(fr, recs, float(delay))
        r.update({"participant": meta.get("participant"), "session": meta.get("session") or os.path.basename(path),
                  "block": b, "planBlock": st.get("planBlock"), "task": st.get("task"),
                  "timeSource": meta.get("timeSource")})
        out.append(r)
    return out, meta


COLUMNS = ["participant", "session", "block", "planBlock", "task", "delayMs", "frames", "tq_mean", "tq_min", "tq_max",
           "measured_ms", "measured_err_mm", "moving_frames", "replay_max_mm", "held_frames", "grips", "grip_lag_min", "grip_lag_max",
           "frame_ms", "frame_hz", "dropped_pct", "track_loss_pct", "tq_ok", "measured_ok", "replay_ok", "grip_ok", "ok",
           "timeSource"]


def fmt(v, d=2):
    if v is None:
        return "-"
    if isinstance(v, bool):
        return "ok" if v else "FAIL"
    if isinstance(v, float):
        return f"{v:.{d}f}"
    return str(v)


def write_csv(rows, path):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        w.writeheader()
        for r in rows:
            w.writerow({k: ("" if r.get(k) is None else (f"{r[k]:.3f}" if isinstance(r[k], float) else r[k])) for k in COLUMNS})


def print_table(rows, meta):
    src = meta.get("timeSource")
    note = "" if src == "XRFrame.predictedDisplayTime" else f"  (time source: {src}; in the headset it should be XRFrame.predictedDisplayTime)"
    print(f"{meta.get('participant')} / {meta.get('session')}{note}")
    print(" blk plan task      delay | t-tq (min..max) | measured (err)       | replay max | grips: lag range        | frame ms / Hz / dropped / lost | result")
    for r in rows:
        print(f" {r['block']:>3} {fmt(r['planBlock']):>4} {fmt(r['task']):<9} {r['delayMs']:>5.0f} | "
              f"{fmt(r['tq_min'])}..{fmt(r['tq_max'])} {fmt(r['tq_ok']):>4} | "
              f"{fmt(r['measured_ms'], 1):>6} ms ({fmt(r['measured_err_mm'], 2)} mm) {fmt(r['measured_ok']):>4} | "
              f"{fmt(r['replay_max_mm'])} mm {fmt(r['replay_ok']):>4} | "
              f"{r['grips']:>3}: {fmt(r['grip_lag_min'], 1)}..{fmt(r['grip_lag_max'], 1)} ms {fmt(r['grip_ok']):>4} | "
              f"{fmt(r['frame_ms'])} / {fmt(r['frame_hz'], 1)} / {fmt(r['dropped_pct'], 1)}% / {fmt(r['track_loss_pct'], 1)}% | "
              f"{'OK' if r['ok'] else 'CHECK'}")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="a session folder, a participant folder or data/")
    ap.add_argument("-o", "--out", help="one CSV for all sessions (default: delay_check.csv in each session folder)")
    a = ap.parse_args(argv)
    dirs = session_dirs(a.path)
    if not dirs:
        sys.exit(f"no session (trials.jsonl) under {a.path}")
    allrows = []
    for d in dirs:
        rows, meta = session_checks(d)
        print_table(rows, meta)
        allrows += rows
        if not a.out:
            write_csv(rows, os.path.join(d, "delay_check.csv"))
    if a.out:
        write_csv(allrows, a.out)
    bad = [r for r in allrows if not r["ok"]]
    print(f"{len(allrows) - len(bad)} / {len(allrows)} blocks OK (added delay measured within +-{TOL_MS:g} ms of the setting)")
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())
