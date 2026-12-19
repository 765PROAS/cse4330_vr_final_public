"""Checks of analysis/metrics.py and analysis/figures.py (implementation plan §8.4).

    python analysis/tests/test_metrics.py            (from the repo root; needs node)
    KEEP=1 python analysis/tests/test_metrics.py     keep the simulated data, tables and figures (path printed)

1. hand-made trial rows, values known: per-condition medians, success rate, delay cost (plan §8.4: "figure 2
   equals the hand-computed value"), exclusions (plan §8.1), ratings, group mean over participants, verdict
2. records of the real task code with the scripted hand (app/tests/sim_export.js): task A and B at
   0 / 25 / 50 / 100 ms for two participants. The bot leaves 200 ms after every stimulus and does not
   correct for the delay, so: RT = 200 ms at every delay, RT slope ~0, delay cost ~0 (within a frame);
   tables, verdict and the five figures are written
"""
import csv
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(REPO, "analysis"))
import metrics as M  # noqa: E402
import figures as F  # noqa: E402

checks = []


def check(name, ok, info=""):
    checks.append((name, bool(ok), info))


def row(p, cond, d, grab, rt=None, mt=None, ok=True, practice=False, status="ok", track=False, early=False, raw=None):
    """raw: t_grab,raw - t_s; by default grab - delay (a grip shown exactly on time)."""
    r = {"participant": p, "cond": cond, "task": "A" if cond.startswith("A") else "B", "delayMs": d,
         "practice": practice, "success": ok, "grab_ms": grab, "raw_ms": grab - d if raw is None else raw, "rt_ms": rt, "mt_ms": mt, "status": status,
         "trackLoss": track, "early": early, "pred_err_cm": None, "dCalled_cm": None}
    r["exclude"] = M.exclusion(r)
    r["use"] = r["exclude"] not in M.EXCLUDE_ALL
    r["use_rtmt"] = r["use"] and not r["exclude"] and rt is not None and mt is not None
    return r


# ---------------------------------------------------------------- 1. hand-made rows
T = []
# participant P1, A moving, 0 ms: grabs 400 / 420 / 500 (median 420), RT 200 / 210 / 220, MT 200 / 210 / 280
T += [row("P1", "A_moving", 0, 400, 200, 200), row("P1", "A_moving", 0, 420, 210, 210),
      row("P1", "A_moving", 0, 500, 220, 280, ok=False)]
# left out of everything: practice (grab 9999), lost tracking, anticipatory
T += [row("P1", "A_moving", 0, 9999, 9, 9, practice=True), row("P1", "A_moving", 0, 9999, 200, 200, status="track_loss"),
      row("P1", "A_moving", 0, 9999, 50, 300, status="anticipatory")]
# 100 ms: grabs 560 / 600 / 640 (median 600) -> cost 600 - 420 - 100 = 80; RT median 205; one unclear onset
T += [row("P1", "A_moving", 100, 560, 200, 260, ok=False), row("P1", "A_moving", 100, 600, 210, 290),
      row("P1", "A_moving", 100, 640, None, None, status="ambiguous_none", ok=False)]
# participant P2: 0 ms median 400, 100 ms median 540 -> cost 40; group mean cost (80 + 40) / 2 = 60
T += [row("P2", "A_moving", 0, 400, 190, 210), row("P2", "A_moving", 100, 540, 190, 250)]
# task B, P1, 0 ms: an early throw is left out of everything
T += [row("P1", "B", 0, 700, 300, 300), row("P1", "B", 0, 650, 30, 600, status="early", early=True)]
ratings = {"P1": {("A", 0): [1], ("A", 100): [4, 5]}}
conds = M.conditions(T, ratings)
C = {(r["participant"], r["cond"], r["delayMs"]): r for r in conds}
a0, a100 = C[("P1", "A_moving", 0)], C[("P1", "A_moving", 100)]
check("1 median grab over kept trials only (practice / track loss / anticipatory out)", a0["grab_ms"] == 420 and a0["used"] == 3,
      f"{a0['grab_ms']}, used {a0['used']} of {a0['trials']}")
check("1 success rate over kept trials", abs(a0["success"] - 2 / 3) < 1e-9 and abs(a100["success"] - 1 / 3) < 1e-9,
      f"{a0['success']:.3f}, {a100['success']:.3f}")
check("1 RT / MT medians (unclear onset left out of RT / MT only)",
      a0["rt_ms"] == 210 and a0["mt_ms"] == 210 and a100["rt_ms"] == 205 and a100["mt_ms"] == 275 and a100["used"] == 3
      and a100["used_rtmt"] == 2, f"0 ms {a0['rt_ms']}/{a0['mt_ms']}, 100 ms {a100['rt_ms']}/{a100['mt_ms']}")
check("1 delay cost = median raw(100) - median raw(0) (figure 2, by hand 80 and 40); plan's form the same here",
      a0["cost_ms"] == 0 and a100["cost_ms"] == 80 and C[("P2", "A_moving", 100)]["cost_ms"] == 40
      and a100["cost_nominal_ms"] == 80)
# a grip shown one frame late (frame rounding): grab 611.1 but raw 500 -> cost 80 stays, the plan's form gets +11.1
Tq = [row("P3", "B", 0, 420), row("P3", "B", 100, 611.1, raw=500)]
cq = {r["delayMs"]: r for r in M.conditions(Tq)}
check("1 frame rounding of the shown grip is not counted as cost (plan's form keeps it)",
      abs(cq[100]["cost_ms"] - 80) < 1e-9 and abs(cq[100]["cost_nominal_ms"] - 91.1) < 1e-9,
      f"cost {cq[100]['cost_ms']:.1f}, nominal {cq[100]['cost_nominal_ms']:.1f}")
check("1 exclusion counts per reason", a0["n_practice"] == 1 and a0["n_track_loss"] == 1 and a0["n_anticipatory"] == 1
      and a100["n_ambiguous"] == 1 and C[("P1", "B", 0)]["n_early"] == 1)
check("1 rating: mean of the blocks of that task x delay", a0["rating"] == 1 and a100["rating"] == 4.5)
G = {(r["cond"], r["delayMs"]): r for r in M.group(conds)}
check("1 group: mean over participants (cost (80 + 40) / 2 = 60)", G[("A_moving", 100)]["cost_ms"] == 60
      and G[("A_moving", 100)]["participants"] == 2 and G[("A_moving", 0)]["grab_ms"] == 410)
E = {(r["cond"], r["delayMs"]): r for r in M.exclusions(T)}
check("1 exclusions table", E[("A_moving", 0)]["kept"] == 4 and E[("A_moving", 0)]["trials"] == 7
      and E[("A_moving", 100)]["kept_rtmt"] == 3 and E[("B", 0)]["early"] == 1)
res = {"trials": T, "conditions": conds, "group": M.group(conds), "exclusions": M.exclusions(T), "blocks": {}}
lines, marks = M.verdict(res)
m = dict(marks)
check("1 verdict: moving-stick unclear onsets 1 of 10 = 10% <= 20% passes", m.get("ambiguous") is True,
      next((x for x in lines if "이동 막대" in x), ""))

# ---------------------------------------------------------------- 2. simulated sessions
node = shutil.which("node")
tmp = tempfile.mkdtemp(prefix="metrics_")
try:
    if node is None:
        check("node found", False)
    else:
        data = os.path.join(tmp, "data")
        for p in ("P1", "P2"):
            for task in ("A", "B"):
                for d in M.LEVELS:
                    out = os.path.join(data, p, f"{task}_{d}")
                    subprocess.run([node, os.path.join(REPO, "app", "tests", "sim_export.js"), out, task, str(d), "90", "72"],
                                   check=True, capture_output=True,
                                   env=dict(os.environ, SIM_CALL_JITTER="0"))   # 12-06: fixed call time, see sim_export.js
                    sj = os.path.join(out, "session.json")
                    meta = json.load(open(sj, encoding="utf-8"))
                    meta.update({"participant": p, "session": f"{p}_{task}_{d}"})
                    json.dump(meta, open(sj, "w", encoding="utf-8"))
                    with open(os.path.join(out, "trials.jsonl"), "a", encoding="utf-8") as f:   # a rating typed in later
                        f.write(json.dumps({"type": "rating", "block": 1, "rating": 1 + M.LEVELS.index(d)}) + "\n")
        res = M.collect(data)
        G = {(r["cond"], r["delayMs"]): r for r in res["group"]}
        frame = 1000 / 72
        for c in ("A_moving", "B"):
            rts = [G[(c, d)]["rt_ms"] for d in M.LEVELS]
            costs = [G[(c, d)]["cost_ms"] for d in M.LEVELS]
            check(f"2 {c}: RT ~200 ms at every delay (bot), slope ~0",
                  all(r is not None and abs(r - 200) <= frame for r in rts) and abs(M.slope(M.LEVELS, rts)) < 0.05,
                  f"RT {[round(r) for r in rts]}, used {[G[(c, d)]['used_rtmt'] if 'used_rtmt' in G[(c, d)] else G[(c, d)]['used'] for d in M.LEVELS]}")
            nom = [G[(c, d)]["cost_nominal_ms"] for d in M.LEVELS]
            # each delay level is a separate recording with other throws, so the bot's reach differs by a few ms
            check(f"2 {c}: delay cost ~0 (the bot ignores the delay), plan's form <= one frame more",
                  all(x is not None and abs(x) <= 5 for x in costs)
                  and all(0 <= n - x <= frame + 0.01 for n, x in zip(nom, costs)),
                  f"cost {[round(x, 1) for x in costs]}, nominal {[round(x, 1) for x in nom]}")
            check(f"2 {c}: ratings 1-4 follow the delay", [G[(c, d)]["rating"] for d in M.LEVELS] == [1, 2, 3, 4])
        check("2 both participants, all conditions present", all(G[(c, d)]["participants"] == 2 for c in M.CONDS for d in M.LEVELS))
        tab = os.path.join(tmp, "tables")
        rc = M.main([data, "-o", tab, "--no-delay-check"])
        files = ["trials.csv", "conditions.csv", "group.csv", "exclusions.csv"]
        n = sum(1 for _ in csv.DictReader(open(os.path.join(tab, "trials.csv"), encoding="utf-8")))
        check("2 metrics.py writes the four tables", rc == 0 and all(os.path.exists(os.path.join(tab, f)) for f in files)
              and n == len(res["trials"]), f"{n} trial rows")
        figs = F.draw_all(res, os.path.join(tmp, "figures"))
        check("2 figures.py writes figures 1-4 and the overview", len(figs) == 5 and all(os.path.getsize(p) > 20000 for p in figs),
              ", ".join(f"{os.path.basename(p)} {os.path.getsize(p) // 1000} kB" for p in figs))
finally:
    if os.environ.get("KEEP"):
        print("kept:", tmp)
    else:
        shutil.rmtree(tmp, ignore_errors=True)

for name, ok, info in checks:
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  ({info})" if info else ""))
bad = sum(not ok for _, ok, _ in checks)
print(f"{len(checks) - bad} / {len(checks)}  " + ("ALL OK" if not bad else "SOME CHECKS FAILED"))
sys.exit(1 if bad else 0)
