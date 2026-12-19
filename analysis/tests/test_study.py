"""Checks of analysis/study.py (main-study analysis, 2026-12-19).

    python analysis/tests/test_study.py            (from the repo root; no node needed)

1. wilson(): the textbook values (Wilson 1927 / Newcombe 1998: 0/10 -> 0-27.8%, 5/10 -> 23.7-76.3%,
   10/10 -> 72.2-100%)
2. fit_logistic(): recovers a known line from large counts; flat counts give slope 0
3. fit_step(): finds the cut of counts made as a step; shape() prefers step there and logistic on a line
4. taken_blocks(): only complete blocks, the last run of a planned block, free blocks kept (a written session)
"""
import json
import math
import os
import shutil
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import study as S  # noqa: E402

fails = []


def check(name, ok, info=""):
    print(f"  [{'OK ' if ok else 'FAIL'}] {name}" + (f"  ({info})" if info else ""))
    if not ok:
        fails.append(name)


print("1. wilson")
for (k, n), (lo, hi) in {(0, 10): (0.0, 0.2775), (5, 10): (0.2366, 0.7634), (10, 10): (0.7225, 1.0)}.items():
    a, b = S.wilson(k, n)
    check(f"{k}/{n}", abs(a - lo) < 5e-4 and abs(b - hi) < 5e-4, f"{a:.4f}-{b:.4f}")
check("n = 0", S.wilson(0, 0) == (None, None))

print("2. fit_logistic")
d = [0, 25, 50, 75, 100]
n = [100000] * 5
k = [round(nn / (1 + math.exp(-(0.8 - 0.02 * x)))) for x, nn in zip(d, n)]
a, b, _ = S.fit_logistic(d, k, n)
check("recovers a = 0.8, b = -0.02", abs(a - 0.8) < 0.01 and abs(b + 0.02) < 2e-4, f"a {a:.4f}, b {b:.5f}")
a, b, _ = S.fit_logistic(d, [30] * 5, [60] * 5)
check("flat counts: slope 0", abs(b) < 1e-9, f"b {b:.2e}")

print("3. fit_step / shape")
step_k, nn = [80, 80, 80, 20, 20], [100] * 5
c, p_lo, p_hi, _ = S.fit_step(d, step_k, nn)
check("cut after 50 ms, 80% -> 20%", c == 50 and abs(p_lo - 0.8) < 1e-9 and abs(p_hi - 0.2) < 1e-9, f"{c}, {p_lo}, {p_hi}")
check("step counts: step wins", S.shape(d, step_k, nn)["best"] == "step")
line_k = [round(1000 * (0.8 - 0.004 * x)) for x in d]
check("line counts: logistic wins", S.shape(d, line_k, [1000] * 5)["best"] == "logistic")
check("flat counts: flat wins", S.shape(d, [500] * 5, [1000] * 5)["best"] == "flat")

print("4. taken_blocks")
tmp = tempfile.mkdtemp()
try:
    lines = []

    def block(b, plan, task, delay, complete, rating=None):
        lines.append({"type": "block_start", "block": b, "planBlock": plan, "task": task, "delayMs": delay})
        lines.append({"type": "block_end", "block": b, "planBlock": plan, "complete": complete})
        if rating:
            lines.append({"type": "rating", "block": b, "rating": rating})

    block(1, 1, "sticks", 0, True, 2)       # planned 1, run again later -> left out
    block(2, 2, "sticks", 25, False)        # stopped early -> left out
    block(3, 1, "sticks", 0, True, 1)       # the last run of planned 1 -> taken
    block(4, 2, "sticks", 25, True, 1)      # taken
    block(5, None, "tricatch", 75, False)   # free, stopped at once -> left out
    block(6, None, "tricatch", 75, True, 3)  # free, complete -> taken
    with open(os.path.join(tmp, "trials.jsonl"), "w", encoding="utf-8") as f:
        f.write("\n".join(json.dumps(x) for x in lines) + "\n")
    got = S.taken_blocks(tmp)
    check("blocks 3, 4, 6", sorted(got) == [3, 4, 6], str(sorted(got)))
    check("block 6 is task B 75 ms, rating 3", got.get(6) == (None, "B", 75, 3), str(got.get(6)))
    check("block 3 keeps its own rating", got.get(3) == (1, "A", 0, 1), str(got.get(3)))
finally:
    shutil.rmtree(tmp)

print("\n" + ("all checks passed" if not fails else f"{len(fails)} FAILED: {fails}"))
sys.exit(1 if fails else 0)
