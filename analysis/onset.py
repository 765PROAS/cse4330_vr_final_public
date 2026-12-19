"""Movement onset t_on: split each grab into reaction time (RT) and movement time (MT).
Implementation plan §6.3 (method), §6.5 (checks: analysis/tests/test_onset.py).

    RT = t_on - t_s            t_s: stimulus. Task A: the stick's drop (tDrop). Task B: the color call (tCall)
    MT = t_grab,raw - t_on     t_grab,raw: the real (undelayed) grip
    grab time = t_grab,delayed - t_s = RT + MT + delay

Both tasks start from rest: task A from the home ring under the first stick (then from the previous
stick), task B from its home ring (2026-12-03, implementation_how §8.7). So both use the same
speed-threshold method on the REAL hand (frames.jsonl raw.p):

 1. velocity by a 3-frame central difference, then a 5-frame centered moving average
 2. the signal s: the speed, or for a task A stick after the first one the velocity component toward
    that stick (the hand may still be moving away from the previous stick when it drops)
 3. the first frame after t_s where s > V_ON for ON_FRAMES frames in a row; then back to the last
    frame before it where s < V_REST (plan §6.3; kept as t_on_thr)
 3b. t_on itself (2026-12-03, after the synthetic check): the plan's rest frame comes LATER the slower
    the movement (+48 ms for 20 cm in 700 ms, -10 ms in 250 ms), so a slower movement under a delay
    would look like a longer reaction. A smooth start has speed ~ (t - t_on)^2, so sqrt(speed) rises
    on a straight line: fit it on the rising frames between FIT_LO and FIT_HI (5-50 %) of the peak and take
    where it reaches 0. The 5-frame smoothing moves that point FIT_SHIFT_FRAMES early at any speed
    (synthetic minimum-jerk reaches, 72-120 Hz), so that is added back. With too few frames to fit,
    t_on = t_on_thr (method 'threshold').
 4. task A first stick: the hand is already under it. Without a crossing before the grip,
    t_on = t_grab,raw (RT up to the grip, MT 0): status 'in_place'
 5. RT < ANTICIPATION_MS: 'anticipatory' (counted apart). No crossing, more than one, no rest frame
    within REST_LOOKBACK_MS before the crossing, or lost tracking: 'ambiguous_*' / 'track_loss'.
    Task B throws marked early (hand left the ring before the call): 'early'.
    All of these are left out of the RT/MT analysis only (use_rtmt = False); grab time and success
    keep them.

The thresholds are set once from the pilot and then frozen before the main study (plan §6.3).

    python analysis/onset.py data/pilot/<session>     -> <session>/onset.csv
    python analysis/onset.py data/P3                  every session of P3
    python analysis/onset.py data/pilot/<s> -o x.csv  one output file
"""
import argparse
import csv
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import load_session, session_dirs  # noqa: E402

# thresholds (plan §6.3); fixed after the pilot
V_ON = 0.20             # m/s, movement
V_REST = 0.05           # m/s, rest
ON_FRAMES = 2           # frames in a row above V_ON
SMOOTH_FRAMES = 5       # moving average width (frames)
ANTICIPATION_MS = 100   # RT below this: anticipatory (a guess, not a reaction)
REST_LOOKBACK_MS = 500  # the rest frame must lie at most this long before t_s
NO_GRAB_WINDOW_MS = 1500  # search window after t_s when there was no grip
FIT_LO, FIT_HI = 0.05, 0.50   # fraction of the peak: frames used for the sqrt(speed) line
                              # (0.10-0.40 left fast reaches with < 3 frames at 72 Hz)
FIT_MIN_POINTS = 3
FIT_SHIFT_FRAMES = 1.5        # the smoothing bias of the fitted zero (frames), added back
FIT_MAX_EARLY_MS = 120        # the fitted onset may lie at most this long before the rest frame
                              # (the rest frame is up to ~80 ms late for slow reaches)
N_STICKS = 6            # task A: sticks in a row (js/sticks.js RULES.n)


def velocity(t, p, smooth=SMOOTH_FRAMES):
    """(n, 3) velocity in m/s from times t (ms) and positions p (m, NaN = not tracked).
    3-frame central difference, then a centered moving average of `smooth` frames. A frame whose
    window holds a NaN stays NaN, so lost tracking is never smoothed over."""
    n = len(t)
    v = np.full((n, 3), np.nan)
    if n >= 3:
        dt = (t[2:] - t[:-2]) / 1000.0
        with np.errstate(invalid="ignore", divide="ignore"):
            v[1:-1] = (p[2:] - p[:-2]) / dt[:, None]
    if smooth <= 1:
        return v
    h = smooth // 2
    out = np.full((n, 3), np.nan)
    for i in range(h, n - h):
        out[i] = v[i - h:i + h + 1].mean(axis=0)   # NaN if any frame in the window is NaN
    return out


def detect(t, s, t_s, t_end, v_on=V_ON, v_rest=V_REST, on_frames=ON_FRAMES, fit=True):
    """Onset in signal s (m/s, one value per frame at times t, ms) between t_s and t_end (ms).
    Returns (t_on or None, status, info) with status 'ok', 'none' (no crossing), 'multiple' (the
    signal fell back to rest and crossed again), 'no_rest' (no rest frame within REST_LOOKBACK_MS
    before t_s) or 'track_loss' (NaN between the rest frame and the crossing).
    info: {t_thr: the plan's rest frame time, method: 'fit' or 'threshold', n_fit: frames fitted}.
    fit=False gives the plan's rule alone (t_on = t_thr)."""
    info = {"t_thr": None, "method": None, "n_fit": 0}
    idx = np.nonzero((t >= t_s) & (t <= t_end))[0]
    if len(idx) == 0:
        return None, "none", info
    above = np.nan_to_num(s, nan=-np.inf) > v_on
    cross = None
    for i in idx:
        if i + on_frames - 1 < len(s) and above[i:i + on_frames].all():
            cross = i
            break
    if cross is None:
        return None, ("track_loss" if np.isnan(s[idx]).any() else "none"), info
    # back to the last rest frame
    j = cross
    while j >= 0 and not (s[j] < v_rest):
        if t[j] < t_s - REST_LOOKBACK_MS:          # moving since long before the stimulus
            return None, "no_rest", info
        if np.isnan(s[j]):
            return None, "track_loss", info
        j -= 1
    if j < 0 or t[j] < t_s - REST_LOOKBACK_MS:
        return None, "no_rest", info
    info["t_thr"] = float(t[j])
    t_on, info["method"] = float(t[j]), "threshold"
    if fit:
        r = fit_onset(t, s, j, cross, t_end)
        if r is not None:
            t_on, info["n_fit"], info["method"] = r[0], r[1], "fit"
    # a second movement: back to rest, then above v_on again, before t_end
    later = np.nonzero((t > t[cross]) & (t <= t_end))[0]
    rested = False
    for i in later:
        if s[i] < v_rest:
            rested = True
        elif rested and i + on_frames - 1 < len(s) and above[i:i + on_frames].all():
            return t_on, "multiple", info
    return t_on, "ok", info


def fit_onset(t, s, j, cross, t_end):
    """Step 3b: zero of the line through sqrt(s) on the rising frames (FIT_LO..FIT_HI of the peak)
    between the rest frame j and the peak, plus FIT_SHIFT_FRAMES frames. None when it cannot be fitted
    or lands outside [rest frame - FIT_MAX_EARLY_MS, crossing]."""
    k_end = int(np.searchsorted(t, t_end, side="right"))
    seg = s[cross:max(k_end, cross + 1)]
    if len(seg) == 0 or np.isnan(seg).all():
        return None
    k = cross + int(np.nanargmax(seg))                # peak of this movement
    pk = s[k]
    idx = [i for i in range(j, k + 1) if FIT_LO * pk <= s[i] <= FIT_HI * pk]
    if len(idx) < FIT_MIN_POINTS:
        return None
    m, b = np.polyfit(t[idx], np.sqrt(s[idx]), 1)
    if not m > 0:
        return None
    frame = float(np.median(np.diff(t[max(0, j - 5):k + 1])))
    t_on = -b / m + FIT_SHIFT_FRAMES * frame
    if t_on < t[j] - FIT_MAX_EARLY_MS or t_on > t[cross]:
        return None
    return float(t_on), len(idx)


def stick_world(rec, y):
    """Task A: world position (m) of stick rec['stick'] at height y, from the stick frame recorded
    with the trial (frameOrigin, frameYaw; local x = (i - (n-1)/2) * gap, z = 0)."""
    x = (rec["stick"] - (N_STICKS - 1) / 2) * rec["gap"]
    o, yaw = rec["frameOrigin"], rec["frameYaw"]
    # three.js rotation about y: local (x, 0, 0) -> world (x cos, 0, -x sin)
    return np.array([o[0] + x * math.cos(yaw), y, o[2] - x * math.sin(yaw)])


def at(t, arr, tx):
    """Row of arr at the frame nearest to time tx."""
    return arr[int(np.argmin(np.abs(t - tx)))]


def trial_onset(rec, fr, vel):
    """One trial record -> dict with t_s, t_on, RT, MT, status, use_rtmt (see the module text)."""
    task = rec.get("task")
    t, raw = fr["t"], fr["raw"]
    if task == "A":
        t_s, kind = rec.get("tDrop"), ("first" if rec.get("order") == 0 else "moving")
    else:
        t_s, kind = rec.get("tCall"), "throw"
    t_raw = rec.get("tGrabRaw")
    out = {"kind": kind, "t_s": t_s, "t_on": None, "t_on_thr": None, "method": None, "rt_ms": None, "mt_ms": None, "status": None}
    if t_s is None or len(t) == 0:
        out["status"] = "no_stimulus" if t_s is None else "no_frames"
        return out
    t_end = t_raw if t_raw is not None else t_s + NO_GRAB_WINDOW_MS

    speed = np.linalg.norm(vel, axis=1)
    if kind == "moving" and all(k in rec for k in ("gap", "frameOrigin", "frameYaw")):
        h0 = at(t, raw, t_s)
        if np.isnan(h0).any():
            out["status"] = "track_loss"
            return out
        u = stick_world(rec, h0[1]) - h0
        u = u / max(np.linalg.norm(u), 1e-9)
        s = vel @ u
    else:
        s = speed

    t_on, st, info = detect(t, s, t_s, t_end)
    out["t_on_thr"], out["method"] = info["t_thr"], info["method"]
    if kind == "first" and st == "none" and t_raw is not None:
        t_on, st, out["method"] = t_raw, "in_place", "in_place"
    if t_on is not None:
        out["t_on"] = t_on
        out["rt_ms"] = t_on - t_s
        out["mt_ms"] = (t_raw - t_on) if t_raw is not None else None
        if st in ("ok", "in_place") and out["rt_ms"] < ANTICIPATION_MS:
            st = "anticipatory"
    if st in ("ok", "in_place") and rec.get("early"):
        st = "early"
    out["status"] = st if st in ("ok", "in_place", "anticipatory", "early", "track_loss", "no_rest") else "ambiguous_" + st
    return out


COLUMNS = ["participant", "session", "block", "task", "delayMs", "practice", "trial", "seq", "stick", "order",
           "throw", "kind", "t_s", "t_on", "t_on_thr", "method", "t_grab_raw", "t_grab_delayed", "rt_ms", "mt_ms", "grab_ms",
           "status", "use_rtmt", "caught", "outcome", "early"]


def session_onsets(path):
    """Rows (dicts with COLUMNS) for every trial record of one session folder."""
    s = load_session(path)
    meta = s["meta"]
    vel_cache = {}
    rows = []
    for rec in s["trials"]:
        b = rec.get("block")
        fr = s["frames"].get(b)
        if fr is None:
            fr = {"t": np.zeros(0), "raw": np.zeros((0, 3))}
        if b not in vel_cache:
            vel_cache[b] = velocity(fr["t"], fr["raw"])
        o = trial_onset(rec, fr, vel_cache[b])
        tg = rec.get("tGrabDelayed")
        rows.append({
            "participant": meta.get("participant"), "session": meta.get("session") or os.path.basename(path),
            "block": b, "task": rec.get("task"), "delayMs": rec.get("delayMs"), "practice": rec.get("practice"),
            "trial": rec.get("trial"), "seq": rec.get("seq"), "stick": rec.get("stick"), "order": rec.get("order"),
            "throw": rec.get("throw"), "kind": o["kind"], "t_s": o["t_s"], "t_on": o["t_on"],
            "t_on_thr": o["t_on_thr"], "method": o["method"],
            "t_grab_raw": rec.get("tGrabRaw"), "t_grab_delayed": tg,
            "rt_ms": o["rt_ms"], "mt_ms": o["mt_ms"],
            "grab_ms": (tg - o["t_s"]) if (tg is not None and o["t_s"] is not None) else None,
            "status": o["status"], "use_rtmt": o["status"] in ("ok", "in_place") and o["mt_ms"] is not None,
            "caught": rec.get("caught"), "outcome": rec.get("outcome"), "early": rec.get("early"),
        })
    return rows


def write_csv(rows, path):
    def fmt(v):
        if isinstance(v, float):
            return f"{v:.2f}"
        return "" if v is None else v
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS)
        w.writeheader()
        for r in rows:
            w.writerow({k: fmt(r.get(k)) for k in COLUMNS})


def summary(rows):
    """Count of statuses per task/kind (printed after a run)."""
    out = {}
    for r in rows:
        key = (r["task"], r["kind"])
        out.setdefault(key, {}).setdefault(r["status"], 0)
        out[key][r["status"]] += 1
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="a session folder, a participant folder or data/")
    ap.add_argument("-o", "--out", help="one CSV for all sessions (default: onset.csv in each session folder)")
    a = ap.parse_args(argv)
    dirs = session_dirs(a.path)
    if not dirs:
        sys.exit(f"no session (trials.jsonl) under {a.path}")
    allrows = []
    for d in dirs:
        rows = session_onsets(d)
        allrows += rows
        if not a.out:
            write_csv(rows, os.path.join(d, "onset.csv"))
        print(f"{d}: {len(rows)} trials")
    if a.out:
        write_csv(allrows, a.out)
    for (task, kind), c in sorted(summary(allrows).items(), key=lambda x: str(x[0])):
        print(f"  {task} {kind:7s} " + ", ".join(f"{k} {v}" for k, v in sorted(c.items())))


if __name__ == "__main__":
    main()
