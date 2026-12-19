"""Checks of analysis/onset.py (implementation plan §6.5).

    python analysis/tests/test_onset.py          (from the repo root; needs node for part 3)

1. synthetic minimum-jerk reaches (10-40 cm in 250-600 ms, and fast ones 15-75 cm in 200-300 ms like
   the task A bot; 72 and 90 Hz, 0.5 mm position noise):
   the detected onset is on average within 0.5 frame of the true onset and within +-1 frame in 90 %
   or more; its bias does not grow with a slower movement (the plan's rest-frame rule does, the
   reason for the fit step 3b)
2. synthetic special cases: no movement, a hand already moving at the stimulus, two movements,
   lost tracking, an anticipatory start, the first stick grabbed in place, a task B early start
3. the real task code with the smooth scripted hand (app/tests/sim_export.js), task A and B at
   delay 0 / 25 / 50 / 100 ms: every trial's onset within 1 frame of the bot's planned onset, the
   median RT the same at every delay (the bot never corrects for the delay), first sticks in place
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
import onset as O  # noqa: E402

checks = []


def check(name, ok, info=""):
    checks.append((name, bool(ok), info))


def reach(hz, t0, D, T, noise, rng, total=3000.0, start=None):
    """Frame times (ms) and positions (m) of a rest -> minimum-jerk reach along x -> rest."""
    t = np.arange(0, total, 1000.0 / hz)
    u = np.clip((t - t0) / T, 0, 1)
    x = D * u ** 3 * (10 - 15 * u + 6 * u * u)
    p = np.stack([x, np.full_like(x, 1.2), np.zeros_like(x)], 1)
    if start is not None:
        p = p + start
    return t, p + rng.normal(0, noise, p.shape)


def speed(t, p):
    return np.linalg.norm(O.velocity(t, p), axis=1)


# ---------------------------------------------------------------- 1. synthetic accuracy
for hz, (Dr, Tr, label) in [(h, c) for h in (72, 90) for c in (((0.10, 0.40), (250, 600), "reach"), ((0.15, 0.75), (200, 300), "fast reach"))]:
    F = 1000.0 / hz
    rng = np.random.default_rng(9)
    err = []
    for _ in range(400):
        D, T, t0 = rng.uniform(*Dr), rng.uniform(*Tr), 1000 + rng.uniform(0, F)
        t, p = reach(hz, t0, D, T, 0.0005, rng)
        t_on, st, _ = O.detect(t, speed(t, p), 800, t0 + T)
        err.append(np.nan if t_on is None else (t_on - t0) / F)
    e = np.array(err)
    within = np.mean(np.abs(e) <= 1)
    check(f"1 synthetic {label} {hz} Hz: all found, mean error within 0.5 frame, >= 90 % within 1 frame",
          not np.isnan(e).any() and abs(np.nanmean(e)) <= 0.5 and within >= 0.90,
          f"mean {np.nanmean(e):+.2f} frames, {within * 100:.0f} % within 1 frame")

F = 1000.0 / 72
rng = np.random.default_rng(3)
bias = {}
for T in (350, 700):
    fit, thr = [], []
    for _ in range(80):
        t0 = 1000 + rng.uniform(0, F)
        t, p = reach(72, t0, 0.20, T, 0.0005, rng)
        t_on, st, info = O.detect(t, speed(t, p), 800, t0 + T)
        fit.append(t_on - t0)
        thr.append(info["t_thr"] - t0)
    bias[T] = (np.mean(fit), np.mean(thr))
d_fit, d_thr = bias[700][0] - bias[350][0], bias[700][1] - bias[350][1]
check("1 slower reach (20 cm in 350 -> 700 ms) does not move the onset by more than 1 frame (fit)",
      abs(d_fit) <= F, f"fit {d_fit:+.1f} ms; the plan's rest frame alone {d_thr:+.1f} ms")

# ---------------------------------------------------------------- 2. special cases
rng = np.random.default_rng(1)
t = np.arange(0, 3000, F)
still = np.tile([0.0, 1.2, 0.0], (len(t), 1)) + rng.normal(0, 0.0003, (len(t), 3))
r = O.detect(t, speed(t, still), 800, 2500)
check("2 no movement -> none", r[0] is None and r[1] == "none", r[1])

# hand drifting at 0.3 m/s the whole time, from long before the stimulus
drift = still.copy()
drift[:, 0] += 0.3 * t / 1000.0
r = O.detect(t, speed(t, drift), 1500, 2500)
check("2 hand already moving at the stimulus -> no_rest or none (never a clean onset)", r[1] in ("no_rest", "none"), r[1])

# two reaches: 1100 ms and 1800 ms
t2, p2 = reach(72, 1100, 0.15, 300, 0.0003, rng)
_, p3 = reach(72, 1800, 0.15, 300, 0.0, rng)
p2[:, 0] += p3[:, 0]
r = O.detect(t2, speed(t2, p2), 1000, 2300)
check("2 two separate movements before the grip -> multiple", r[1] == "multiple", r[1])

# lost tracking in the middle of the reach
t4, p4 = reach(72, 1100, 0.25, 350, 0.0003, rng)
p4[(t4 > 1180) & (t4 < 1260)] = np.nan
r = O.detect(t4, speed(t4, p4), 1000, 1450)
check("2 lost tracking during the start -> track_loss", r[1] == "track_loss", r[1])


def trial(rec, t, p):
    fr = {"t": t, "raw": p}
    return O.trial_onset(rec, fr, O.velocity(t, p))


# anticipatory: onset 60 ms after the stimulus (task B record)
t5, p5 = reach(72, 1060, 0.25, 350, 0.0003, rng)
o = trial({"task": "B", "tCall": 1000.0, "tGrabRaw": 1410.0}, t5, p5)
check("2 RT < 100 ms -> anticipatory", o["status"] == "anticipatory", f"{o['status']}, RT {o['rt_ms']:.0f} ms")

# task B early start: the record says the hand left the ring before the call
t6, p6 = reach(72, 1250, 0.25, 350, 0.0003, rng)
o = trial({"task": "B", "tCall": 1000.0, "tGrabRaw": 1600.0, "early": True}, t6, p6)
check("2 task B early start -> early (left out of RT/MT)", o["status"] == "early", o["status"])

# first stick: the hand only closes (no reach) -> t_on = t_grab_raw
o = trial({"task": "A", "order": 0, "tDrop": 1000.0, "tGrabRaw": 1230.0}, t, still)
check("2 first stick without a reach -> in_place, RT = grip - drop, MT 0",
      o["status"] == "in_place" and abs(o["rt_ms"] - 230) < 1e-6 and o["mt_ms"] == 0, o["status"])

# moving stick: the hand still moves AWAY from the new stick when it drops -> the component toward
# the new stick finds the new reach (stick 0 at x = -0.375 m with gap 0.15; the hand at x = 0)
t7 = np.arange(0, 3000, F)
u_back = np.clip((t7 - 900) / 300, 0, 1)
u_new = np.clip((t7 - 1250) / 300, 0, 1)
mj = lambda u: u ** 3 * (10 - 15 * u + 6 * u * u)                       # noqa: E731
x7 = 0.15 * mj(u_back) - 0.525 * mj(u_new)                              # still going right at the drop
p7 = np.stack([x7, np.full_like(x7, 1.2), np.zeros_like(x7)], 1) + rng.normal(0, 0.0003, (len(t7), 3))
rec = {"task": "A", "order": 2, "stick": 0, "gap": 0.15, "frameOrigin": [0, 0, 0], "frameYaw": 0.0,
       "tDrop": 1100.0, "tGrabRaw": 1560.0}
o = trial(rec, t7, p7)
check("2 moving stick, hand still moving the other way at the drop -> onset of the new reach",
      o["status"] == "ok" and abs(o["t_on"] - 1250) <= F, f"{o['status']}, t_on {o['t_on']}")

# ---------------------------------------------------------------- 3. scripted hand, real task code
node = shutil.which("node")
if node is None:
    check("3 node found (needed for the scripted hand)", False)
else:
    tmp = tempfile.mkdtemp(prefix="onset_")
    try:
        med = {"A": {}, "B": {}}
        for task in ("A", "B"):
            for delay in (0, 25, 50, 100):
                out = os.path.join(tmp, f"{task}{delay}")
                subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(delay), "60"],
                               check=True, capture_output=True)
                rows = O.session_onsets(out)
                frames_of = O.load_session(out)["frames"]
                speeds = {k: np.linalg.norm(O.velocity(v["t"], v["raw"]), axis=1) for k, v in frames_of.items()}
                truth = [json.loads(line) for line in open(os.path.join(out, "truth.jsonl"), encoding="utf-8")]
                key = (lambda x: (x["seq"], x["stick"])) if task == "A" else (lambda x: x["throw"])
                tr = {key(x): x for x in truth}
                matched, errs, rts, bad, slow = 0, [], [], [], 0
                for r in rows:
                    x = tr.get(key(r))
                    if x is None:
                        continue
                    matched += 1
                    # the bot's peak speed as onset.py sees it: the smoothed speed of the recorded frames
                    # (1.875 x distance / duration was close to V_ON for some throws and the smoothing
                    # took it below: a flaky check, 12-03)
                    fr = frames_of[r["block"]]
                    win = (fr["t"] >= x["onset"]) & (fr["t"] <= x["pressRaw"])
                    peak = float(np.nanmax(speeds[r["block"]][win])) if win.any() else 0.0
                    if r["kind"] == "first":
                        ok = r["status"] == "in_place" and abs(r["t_on"] - r["t_grab_raw"]) < 1e-6
                    elif peak < O.V_ON:          # too slow to cross the threshold: no onset is the right answer
                        ok = r["status"] == "ambiguous_none"
                        slow += 1
                    else:
                        ok = r["status"] == "ok" and r["t_on"] is not None and abs(r["t_on"] - x["onset"]) <= F
                        if r["t_on"] is not None:
                            errs.append(r["t_on"] - x["onset"])
                    if not ok:
                        bad.append((key(r), r["status"], r["t_on"], x["onset"]))
                    if r["use_rtmt"]:
                        rts.append(r["rt_ms"])
                med[task][delay] = float(np.median(rts)) if rts else float("nan")
                e = np.array(errs) if errs else np.array([np.nan])
                check(f"3 task {task}, delay {delay:3d} ms: every onset within 1 frame of the bot's plan",
                      matched >= 5 and not bad,
                      f"{matched} trials ({slow} slower than V_ON), reach error {np.nanmin(e):+.1f}..{np.nanmax(e):+.1f} ms" + (f", bad {bad[:3]}" if bad else ""))
        for task in ("A", "B"):
            m = med[task]
            spread = max(m.values()) - min(m.values())
            check(f"3 task {task}: median RT the same at every delay (within 1 frame)", spread <= F,
                  " / ".join(f"{d} ms: {v:.1f}" for d, v in m.items()))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

for name, ok, info in checks:
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  ({info})" if info else ""))
ok = all(c[1] for c in checks)
print(f"{sum(c[1] for c in checks)} / {len(checks)}")
print("ALL OK" if ok else "SOME CHECKS FAILED")
sys.exit(0 if ok else 1)
