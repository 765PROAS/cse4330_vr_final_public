"""Export the recorded blocks into one folder per task, for writing the report (2026-12-03).

    python analysis/export.py data/pilot            -> export/pilot_<date of the first session>/
    python analysis/export.py data/pilot -o export/pilot_1203

Only blocks that ran to the end (a block_end line with complete = true) are taken: blocks stopped by
the experimenter and sessions left without an end (page reloaded, settings changed) are listed in
README.md as left out, and the raw data/ folders are not touched.

    <out>/README.md         sessions and blocks taken / left out, settings of each block, the rule
    <out>/verdict.txt       metrics.py's pilot verdict on everything taken (Korean)
    <out>/delay_check.csv   check_delay.py, one row per block taken
    <out>/overview.png      figures 1-4 with both tasks
    <out>/A/, <out>/B/      per task: summary.md (the table for the report), trials.csv, conditions.csv,
                            group.csv, exclusions.csv, blocks.csv, trials_raw.jsonl, figures/
The CSV columns are those of metrics.py (module text there).
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import metrics as M                      # noqa: E402
from load import read_jsonl, session_dirs  # noqa: E402

TASKS = {"A": "sticks", "B": "tricatch"}
SETTINGS = {                             # trial record fields that describe the task setting
    "A": ["len", "gap", "radius", "tolH", "tolZ", "gScale", "intervalMs"],
    "B": ["throwDist", "flightT", "spinRps", "bScoring", "objTol", "colorTie", "bWindowMs", "callDelay", "callJitter", "tipTol", "gScale"],
}
BLOCK_COLS = ["session", "block", "planBlock", "task", "delayMs", "practiceN", "target", "trials", "complete",
              "rating", "taken", "why", "settings"]


def task_letter(name):
    return "A" if name in ("sticks", "A") else "B"


def blocks_of(path):
    """Every block_start of a session with its end, rating and settings: [dict]."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    sid = os.path.basename(os.path.normpath(path))
    out = {}
    for r in lines:
        if r.get("type") == "block_start":
            out[r["block"]] = {"session": sid, "block": r["block"], "planBlock": r.get("planBlock"),
                               "task": task_letter(r.get("task")), "delayMs": r.get("delayMs"),
                               "practiceN": r.get("practiceN"), "target": r.get("target"), "trials": 0,
                               "complete": False, "rating": None, "settings": ""}
    for r in lines:
        b = out.get(r.get("block"))
        if b is None:
            continue
        if r.get("type") == "block_end":
            b["complete"] = bool(r.get("complete"))
            b["trials"] = r.get("trials")
            b["rating"] = r.get("rating") or b["rating"]
        elif r.get("type") == "rating":
            b["rating"] = r.get("rating")
        elif not r.get("type") and not b["settings"]:
            keys = SETTINGS[b["task"]]
            b["settings"] = " ".join(f"{k}={r[k]}" for k in keys if r.get(k) is not None)
    for b in out.values():
        b["taken"] = b["complete"]
        b["why"] = "yes" if b["complete"] else "NO (not finished)"
    return sorted(out.values(), key=lambda b: b["block"])


def collect(path, skip=()):
    """metrics.collect restricted to the completed blocks. A planned block run more than once (a rerun
    after a setting changed) counts only in its last completed run; skip: 'session:block' left out by hand."""
    dirs = session_dirs(path)
    blocks = [b for d in dirs for b in blocks_of(d)]
    last = {}
    for b in blocks:                     # sessions are sorted by time, blocks by number
        if f"{b['session']}:{b['block']}" in skip:
            b["taken"], b["why"] = False, "NO (skipped by hand)"
        elif b["taken"] and b["planBlock"]:
            if b["planBlock"] in last:
                last[b["planBlock"]]["taken"] = False
                last[b["planBlock"]]["why"] = "NO (run again later)"
            last[b["planBlock"]] = b
    trials, ratings, raw = [], {}, {"A": [], "B": []}
    for d in dirs:
        sid = os.path.basename(os.path.normpath(d))
        bs = [b for b in blocks if b["session"] == sid]
        keep = {b["block"] for b in bs if b["taken"]}
        if not keep:
            continue
        trials += [t for t in M.session_trials(d) if t["block"] in keep]
        for b in bs:
            if b["taken"] and b["rating"]:
                p = os.path.basename(os.path.dirname(os.path.normpath(d)))
                ratings.setdefault(p, {}).setdefault((b["task"], b["delayMs"]), []).append(b["rating"])
        for r in read_jsonl(os.path.join(d, "trials.jsonl")):
            if r.get("block") in keep and not r.get("type"):
                raw[task_letter(r.get("task"))].append(dict(r, session=os.path.basename(os.path.normpath(d))))
    return dirs, blocks, trials, ratings, raw


def result(trials, ratings, blocks, dirs):
    """metrics.py's result dict for these trials; blocks: the completed planned blocks (one participant)."""
    conds = M.conditions(trials, ratings)
    blocks_by_p = {p: sorted({(b["planBlock"], b["task"], b["delayMs"], True) for b in blocks
                              if b["taken"] and b["planBlock"]}) for p in {t["participant"] for t in trials}}
    return {"dirs": dirs, "trials": trials, "conditions": conds, "group": M.group(conds),
            "exclusions": M.exclusions(trials), "blocks": blocks_by_p}


def summary_md(task, res):
    """The table to copy into the report: one row per condition and delay."""
    rows = [g for g in res["group"] if g["cond"].startswith(task)]
    excl = {(e["cond"], e["delayMs"]): e for e in res["exclusions"]}
    L = [f"# Task {task}: summary (medians per condition; times in ms)", "",
         "| condition | delay | trials | used | used RT/MT | success (all) | success (used) | grab | RT | MT | delay cost | rating |",
         "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    def all_success(c, d):               # every non-practice trial, before the exclusions of plan 8.1
        xs = [t["success"] for t in res["trials"] if t["cond"] == c and t["delayMs"] == d and not t["practice"]]
        return f"{100 * sum(xs) / len(xs):.0f}% ({sum(xs)}/{len(xs)})" if xs else "-"
    for g in sorted(rows, key=lambda g: (g["cond"], g["delayMs"])):
        e = excl.get((g["cond"], g["delayMs"]), {})
        L.append(f"| {M.COND_NAMES[g['cond']]} | {g['delayMs']} | {e.get('trials', '-')} | {e.get('kept', '-')} | "
                 f"{e.get('kept_rtmt', '-')} | {all_success(g['cond'], g['delayMs'])} | {M.pct(g['success'])} | {M.ms(g['grab_ms'])} | {M.ms(g['rt_ms'])} | "
                 f"{M.ms(g['mt_ms'])} | {M.ms(g['cost_ms'])} | {M.num(g['rating'], 1)} |")
    L += ["", "- success (all): every trial after practice; success (used): only the trials left after the exclusions.",
          "- delay cost = median raw grab time at the delay - at 0 ms (metrics.py cost_ms). "
          "0 means the grab is late by the delay only.",
          "- used: trials left after practice, tracking loss, anticipation (RT < 100 ms) and early starts; "
          "used RT/MT also drops unclear onsets (plan 8.1).", ""]
    L += ["## Slopes over the delay (ms per ms)", "", "| condition | RT | MT |", "|---|---|---|"]
    for c in sorted({g["cond"] for g in rows}):
        gs = sorted((g for g in rows if g["cond"] == c), key=lambda g: g["delayMs"])
        xs = [g["delayMs"] for g in gs]
        L.append(f"| {M.COND_NAMES[c]} | {M.num(M.slope(xs, [g['rt_ms'] for g in gs]), 2, True)} | "
                 f"{M.num(M.slope(xs, [g['mt_ms'] for g in gs]), 2, True)} |")
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="a participant folder (data/pilot, data/P3) or a session folder")
    ap.add_argument("-o", "--out", help="output folder (default export/<participant>_<first session date>)")
    ap.add_argument("--skip", nargs="*", default=[], help="blocks to leave out, as session:block (20261203_222040:3)")
    ap.add_argument("--no-figures", action="store_true")
    a = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    dirs, blocks, trials, ratings, raw = collect(a.path, set(a.skip))
    if not trials:
        sys.exit(f"no completed block under {a.path}")
    first = os.path.basename(os.path.normpath(dirs[0]))[:8]
    part = trials[0]["participant"]
    out = a.out or os.path.join(os.path.dirname(HERE), "export", f"{part}_{first}")
    os.makedirs(out, exist_ok=True)
    res = result(trials, ratings, blocks, dirs)

    import check_delay
    delay_rows = []
    taken = {(b["session"], b["block"]) for b in blocks if b["taken"]}
    for d in dirs:
        rows, _ = check_delay.session_checks(d)
        delay_rows += [r for r in rows if (str(r["session"]), r["block"]) in taken]
    M.write_csv(delay_rows, check_delay.COLUMNS, os.path.join(out, "delay_check.csv"))
    lines, _ = M.verdict(res, delay_rows)
    with open(os.path.join(out, "verdict.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    for task in ("A", "B"):
        tt = [t for t in trials if t["task"] == task]
        if not tt:
            continue
        sub = result(tt, ratings, [b for b in blocks if b["task"] == task], dirs)
        td = os.path.join(out, task)
        M.write_tables(sub, td)
        M.write_csv([b for b in blocks if b["task"] == task], BLOCK_COLS, os.path.join(td, "blocks.csv"))
        with open(os.path.join(td, "trials_raw.jsonl"), "w", encoding="utf-8") as f:
            for r in raw[task]:
                f.write(json.dumps(r, ensure_ascii=False) + "\n")
        with open(os.path.join(td, "summary.md"), "w", encoding="utf-8") as f:
            f.write(summary_md(task, sub))
        if not a.no_figures:
            import figures
            figures.draw_all(sub, os.path.join(td, "figures"), pdf=True)
            if task == "A":                  # figure 4 (called tip vs miss) is task B only
                for ext in ("png", "pdf"):
                    os.remove(os.path.join(td, "figures", f"fig4_tip.{ext}"))
    if not a.no_figures:
        import figures
        p = figures.draw_all(res, os.path.join(out, "_all"), pdf=False)[-1]
        os.replace(p, os.path.join(out, "overview.png"))
        for f in os.listdir(os.path.join(out, "_all")):
            os.remove(os.path.join(out, "_all", f))
        os.rmdir(os.path.join(out, "_all"))

    # README
    L = [f"# Export of {a.path} ({part})", "",
         "Rule: only blocks that ran to the end are taken; a planned block run more than once counts in its last run only. The raw folders under data/ are not changed.", "",
         "| session | block | plan block | task | delay | practice + trials | done | rating | taken | settings |",
         "|---|---|---|---|---|---|---|---|---|---|"]
    for b in blocks:
        L.append(f"| {b['session']} | {b['block']} | {b['planBlock'] or '-'} | {b['task']} | {b['delayMs']} | "
                 f"{b['practiceN']} + {(b['target'] or 0) - (b['practiceN'] or 0)} | {b['trials']} | "
                 f"{b['rating'] or '-'} | {b['why']} | {b['settings']} |")
    done = sorted({(b["task"], b["delayMs"]) for b in blocks if b["taken"]})
    L += ["", f"Taken: {len([b for b in blocks if b['taken']])} blocks, "
          f"{', '.join(f'{t} {d} ms' for t, d in done)}; {len(trials)} trial records.", "",
          "Files: verdict.txt (pilot verdict), delay_check.csv (check_delay per block), overview.png, "
          "A/ and B/ (summary.md, trials.csv, conditions.csv, group.csv, exclusions.csv, blocks.csv, "
          "trials_raw.jsonl, figures/)."]
    with open(os.path.join(out, "README.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")

    print(f"→ {out}")
    for b in blocks:
        print(f"  {b['session']} block {b['block']} (plan {b['planBlock']}) {b['task']} {b['delayMs']:>3} ms "
              f"{b['trials']}/{(b['target'] or 0)} {b['why']}")
    print()
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
