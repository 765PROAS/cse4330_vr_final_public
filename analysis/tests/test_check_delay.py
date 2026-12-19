"""Checks of analysis/check_delay.py.

    python analysis/tests/test_check_delay.py          (from the repo root; needs node)

1. records of the real task code with the scripted hand (app/tests/sim_export.js), task A and B at
   delay 0 / 25 / 50 / 100 ms, 72 and 90 Hz: every block OK, measured delay within +-2 ms
2. broken records must be caught:
   a. the shown hand really lags 10 ms more than the setting  -> measured delay +10 ms, block not OK
   b. one frame asked the delay line for another delay (t - tq)  -> tq check fails
   c. a grip event that came one frame too late                  -> grip check fails
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(REPO, "analysis"))
import check_delay as C  # noqa: E402

checks = []


def check(name, ok, info=""):
    checks.append((name, bool(ok), info))


def lines(path):
    return [json.loads(x) for x in open(path, encoding="utf-8") if x.strip()]


def write(path, rows):
    with open(path, "w", encoding="utf-8") as f:
        f.writelines(json.dumps(r) + "\n" for r in rows)


node = shutil.which("node")
tmp = tempfile.mkdtemp(prefix="delaychk_")
try:
    if node is None:
        check("node found", False)
    else:
        # 1. good records
        for task in ("A", "B"):
            for hz in (72, 90):
                for delay in (0, 25, 50, 100):
                    out = os.path.join(tmp, f"{task}{hz}_{delay}")
                    subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(delay), "30", str(hz)],
                                   check=True, capture_output=True)
                    rows, _ = C.session_checks(out)
                    r = rows[0]
                    check(f"1 task {task}, {hz} Hz, delay {delay:3d}: block OK, measured {C.fmt(r['measured_ms'], 1)} ms",
                          len(rows) == 1 and r["ok"] and abs(r["measured_ms"] - delay) <= C.TOL_MS and r["grips"] > 0,
                          f"grips {r['grips']} lag {C.fmt(r['grip_lag_min'], 1)}..{C.fmt(r['grip_lag_max'], 1)} ms, replay {C.fmt(r['replay_max_mm'])} mm")

        # 2. broken copies of the task A, 72 Hz, 50 ms record
        base = os.path.join(tmp, "A72_50")

        def broken(name, edit_frames=None, edit_trials=None):
            d = os.path.join(tmp, name)
            shutil.copytree(base, d)
            if edit_frames:
                fr = lines(os.path.join(d, "frames.jsonl"))
                edit_frames(fr)
                write(os.path.join(d, "frames.jsonl"), fr)
            if edit_trials:
                tr = lines(os.path.join(d, "trials.jsonl"))
                edit_trials(tr)
                write(os.path.join(d, "trials.jsonl"), tr)
            return C.session_checks(d)[0][0]

        def lag_more(fr):                     # shown(t) = raw(t - 60 ms) while the record says 50
            t = np.array([f["t"] for f in fr])
            raw = np.array([f["raw"]["p"] for f in fr], dtype=float)
            for f in fr:
                tx = f["t"] - 60.0
                if tx >= t[0]:
                    f["shown"]["p"] = [float(np.interp(tx, t, raw[:, k])) for k in range(3)]
        r = broken("lag60", lag_more)
        check("2a shown hand 10 ms later than the setting -> measured ~60 ms, block not OK",
              not r["ok"] and r["measured_ok"] is False and abs(r["measured_ms"] - 60) <= 1, f"measured {C.fmt(r['measured_ms'], 1)} ms")

        def tq_off(fr):
            fr[len(fr) // 2]["shown"]["tq"] += 25
        r = broken("tq", tq_off)
        check("2b one frame with another delay (t - tq) -> tq check fails", r["tq_ok"] is False and not r["ok"],
              f"t - tq {C.fmt(r['tq_min'])}..{C.fmt(r['tq_max'])}")

        def late_grip(tr):
            for x in tr:
                if x.get("tGrabDelayed") is not None:
                    x["tGrabDelayed"] += 1000 / 72
                    break
        r = broken("grip", edit_trials=late_grip)
        check("2c one grip a frame too late -> grip check fails", r["grip_ok"] is False and not r["ok"],
              f"lag {C.fmt(r['grip_lag_min'], 1)}..{C.fmt(r['grip_lag_max'], 1)} ms")

        # 2d/2e (2026-12-03, pilot blocks 5 and 7): tracking lost for 40 frames. js/delay.js skips the lost
        # samples, so while tq is past the newest sample it shows that sample (held); written here as its
        # own loop over the frames, separate from check_delay.replay_expected
        def lose_tracking(fr, wrong_mm=0.0):
            a = len(fr) // 2
            for f in fr[a:a + 40]:
                f["raw"]["v"], f["raw"]["p"] = False, None
            samples = []                                   # (t, p) of the valid samples so far
            for f in fr:
                if f["raw"].get("v") and f["raw"].get("p") is not None:
                    samples.append((f["t"], f["raw"]["p"]))
                tq = f["shown"].get("tq")
                if tq is None or not samples or not f["shown"].get("v"):
                    continue
                if tq >= samples[-1][0]:
                    p = list(samples[-1][1])
                    if not (f["raw"].get("v")) and tq > samples[-1][0]:
                        p[0] += wrong_mm / 1000
                elif tq < samples[0][0]:
                    p = list(samples[0][1])
                else:
                    j = next(i for i in range(len(samples) - 1, -1, -1) if samples[i][0] <= tq)
                    (ta, pa), (tb, pb) = samples[j], samples[j + 1]
                    u = (tq - ta) / (tb - ta)
                    p = [pa[k] + u * (pb[k] - pa[k]) for k in range(3)]
                f["shown"]["p"] = p
        r = broken("gap", lose_tracking)
        check("2d tracking lost for 40 frames, the shown hand held at the newest sample -> block OK",
              r["ok"] and r["replay_ok"] and r["held_frames"] > 0,
              f"held {r['held_frames']} frames, replay max {C.fmt(r['replay_max_mm'])} mm")
        r = broken("gap_wrong", lambda fr: lose_tracking(fr, 20.0))
        check("2e the same gap, but the held hand drawn 20 mm off -> replay check fails",
              r["replay_ok"] is False and not r["ok"], f"replay max {C.fmt(r['replay_max_mm'])} mm")
finally:
    shutil.rmtree(tmp, ignore_errors=True)

for name, ok, info in checks:
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  ({info})" if info else ""))
ok = all(c[1] for c in checks)
print(f"{sum(c[1] for c in checks)} / {len(checks)}")
print("ALL OK" if ok else "SOME CHECKS FAILED")
sys.exit(0 if ok else 1)
