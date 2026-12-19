"""Main-study analysis (2026-12-19): success vs delay with Wilson intervals, the shape of that curve
(flat / logistic line / step), RT and MT with the survivorship of the grab-based measures, ratings.

    python analysis/study.py data                      every participant (pilot left out)
    python analysis/study.py data --experimenter P2    also every result without that participant
    python analysis/study.py data -o <dir>             tables and figures into <dir> (default analysis/tables/main)

Why a new module next to metrics.py (which stays as the pilot / rehearsal verdict and its tests):
  * the delay levels come from the data: 75 ms (and any other) free blocks are measured too
  * only blocks that ran to the end count, and a planned block run more than once counts in its last run
    (export.py's rule); metrics.py takes every trial record
  * success is over EVERY trial after practice (plan §8.1 exclusions are for RT / MT): a trial the
    person started too early still counts as caught or missed
  * RT is also given over all trials with a clear onset, caught or missed. Grab time and MT exist only
    for trials that ended in a grab; at a delay where few grabs happen, the slow attempts are missing
    from them and they come out short (survivorship). RT over all trials does not have that bias.

Shape of the success curve, per condition, from the pooled counts (binomial maximum likelihood):
    flat      p(d) = p                                       1 parameter
    logistic  logit p(d) = a + b d                           2 parameters
    step      p(d) = p_lo for d <= c, p_hi for d > c         3 parameters (c among the measured levels)
AIC = 2k - 2 log L; a difference below 2 is not a difference. Pooling ignores who did which trial
(participants differ), so the comparison is read as a description, not a test.
"""
import argparse
import csv
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import read_jsonl, session_dirs  # noqa: E402
import metrics as M                        # noqa: E402

CONDS = ["A_first", "A_moving", "B"]
COND_KO = {"A_first": "A 첫 막대", "A_moving": "A 이동 막대", "B": "B 3색 캐치"}
Z95 = 1.959964


# ---------------------------------------------------------------- blocks and trials

def taken_blocks(path):
    """Blocks of one session that count: {block: (planBlock or None, task 'A' | 'B', delayMs, rating)}.
    Only blocks whose block_end says complete; of a planned block run more than once, the last run."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    starts = {r["block"]: r for r in lines if r.get("type") == "block_start"}
    rating = {}
    for r in lines:
        if r.get("type") in ("block_end", "rating") and r.get("rating"):
            rating[r["block"]] = r["rating"]
    done, last_of_plan = {}, {}
    for r in lines:
        if r.get("type") != "block_end" or not r.get("complete"):
            continue
        b, st = r["block"], starts.get(r["block"], {})
        task = "A" if st.get("task") == "sticks" else "B"
        done[b] = (st.get("planBlock"), task, st.get("delayMs"), rating.get(b))
        if st.get("planBlock"):
            last_of_plan[st["planBlock"]] = max(b, last_of_plan.get(st["planBlock"], 0))
    return {b: v for b, v in done.items() if not v[0] or last_of_plan[v[0]] == b}


def collect(path, with_pilot=False):
    """(trials, blocks): metrics.session_trials rows of the taken blocks only, and one row per taken block."""
    dirs = session_dirs(path)
    if not with_pilot:
        dirs = [d for d in dirs if "pilot" not in os.path.normpath(d).split(os.sep)]
    trials, blocks = [], []
    for d in dirs:
        keep = taken_blocks(d)
        rows = [t for t in M.session_trials(d) if t["block"] in keep]
        trials += rows
        part = rows[0]["participant"] if rows else os.path.basename(os.path.dirname(d))
        for b, (plan, task, delay, rating) in sorted(keep.items()):
            blocks.append({"participant": part, "session": os.path.basename(d), "block": b, "planBlock": plan,
                           "task": task, "delayMs": delay, "rating": rating,
                           "trials": sum(1 for t in rows if t["block"] == b and not t["practice"])})
    return trials, blocks


# ---------------------------------------------------------------- statistics

def wilson(k, n, z=Z95):
    """Wilson score interval (lo, hi) of k successes in n trials; (None, None) for n = 0."""
    if n == 0:
        return None, None
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0.0, c - h), min(1.0, c + h)


def loglik(k, n, p):
    """Binomial log likelihood (without the constant) of counts k of n at probabilities p (arrays)."""
    p = np.clip(np.asarray(p, float), 1e-12, 1 - 1e-12)
    return float(np.sum(k * np.log(p) + (n - k) * np.log(1 - p)))


def fit_logistic(d, k, n, iters=100):
    """Maximum-likelihood a, b of logit p = a + b d (Newton-Raphson). Returns (a, b, logL)."""
    d, k, n = (np.asarray(x, float) for x in (d, k, n))
    X = np.column_stack([np.ones_like(d), d])
    beta = np.array([math.log((k.sum() + 0.5) / (n.sum() - k.sum() + 0.5)), 0.0])
    for _ in range(iters):
        p = 1 / (1 + np.exp(-X @ beta))
        g = X.T @ (k - n * p)
        H = (X * (n * p * (1 - p))[:, None]).T @ X
        try:
            step = np.linalg.solve(H, g)
        except np.linalg.LinAlgError:
            break
        beta = beta + step
        if np.abs(step).max() < 1e-10:
            break
    p = 1 / (1 + np.exp(-X @ beta))
    return float(beta[0]), float(beta[1]), loglik(k, n, p)


def fit_step(d, k, n):
    """Best step p_lo (d <= c) / p_hi (d > c) over the cut c between measured levels.
    Returns (c, p_lo, p_hi, logL); c is the last level of the low side."""
    d, k, n = (np.asarray(x, float) for x in (d, k, n))
    best = None
    for c in sorted(set(d))[:-1]:
        lo, hi = d <= c, d > c
        p_lo, p_hi = k[lo].sum() / n[lo].sum(), k[hi].sum() / n[hi].sum()
        ll = loglik(k, n, np.where(lo, p_lo, p_hi))
        if best is None or ll > best[3]:
            best = (float(c), float(p_lo), float(p_hi), ll)
    return best


def shape(d, k, n):
    """Flat / logistic / step fits of one condition's counts per delay (see the module text)."""
    d, k, n = (np.asarray(x, float) for x in (d, k, n))
    p0 = k.sum() / n.sum()
    ll0 = loglik(k, n, np.full_like(d, p0))
    a, b, ll1 = fit_logistic(d, k, n)
    c, p_lo, p_hi, ll2 = fit_step(d, k, n)
    llsat = loglik(k, n, k / n)
    aic = {"flat": 2 * 1 - 2 * ll0, "logistic": 2 * 2 - 2 * ll1, "step": 2 * 3 - 2 * ll2}
    return {"levels": len(d), "trials": int(n.sum()), "p_flat": p0, "logL_flat": ll0,
            "a": a, "b_per_100ms": 100 * b, "logL_logistic": ll1,
            "step_cut_ms": c, "p_lo": p_lo, "p_hi": p_hi, "logL_step": ll2, "logL_saturated": llsat,
            "aic_flat": aic["flat"], "aic_logistic": aic["logistic"], "aic_step": aic["step"],
            "best": min(aic, key=aic.get),
            # likelihood-ratio test of the logistic slope (does success depend on the delay at all), 1 df
            "lr_slope": 2 * (ll1 - ll0), "p_slope": math.erfc(math.sqrt(max(0.0, ll1 - ll0)))}


def median(xs):
    return M.median(xs)


# ---------------------------------------------------------------- tables

def levels_of(trials):
    return sorted({t["delayMs"] for t in trials if t["delayMs"] is not None})


def success_rows(trials, parts=None):
    """Success over every trial after practice, per participant x condition x delay and pooled ('all')."""
    trials = [t for t in trials if not t["practice"] and (parts is None or t["participant"] in parts)]
    out = []
    who = sorted({t["participant"] for t in trials})
    for c in CONDS:
        for d in levels_of(trials):
            for p in who + ["all"]:
                ts = [t for t in trials if t["cond"] == c and t["delayMs"] == d and (p == "all" or t["participant"] == p)]
                if not ts:
                    continue
                k, n = sum(t["success"] for t in ts), len(ts)
                lo, hi = wilson(k, n)
                row = {"participant": p, "cond": c, "delayMs": d, "k": k, "n": n, "success": k / n, "lo": lo, "hi": hi}
                if p == "all":   # the mean of the participants' rates and their spread
                    rates = [sum(t["success"] for t in ts if t["participant"] == q) / sum(1 for t in ts if t["participant"] == q)
                             for q in who if any(t["participant"] == q for t in ts)]
                    row["participants"] = len(rates)
                    row["mean_of_participants"] = float(np.mean(rates))
                    row["min_participant"], row["max_participant"] = float(min(rates)), float(max(rates))
                out.append(row)
    return out


def shape_rows(success, label):
    """shape() of every condition from the pooled rows of success_rows()."""
    out = []
    for c in CONDS:
        rs = sorted((r for r in success if r["participant"] == "all" and r["cond"] == c), key=lambda r: r["delayMs"])
        if len(rs) < 3:
            continue
        s = shape([r["delayMs"] for r in rs], [r["k"] for r in rs], [r["n"] for r in rs])
        out.append(dict(set=label, cond=c, **s))
    return out


def timing_rows(trials):
    """Per participant x condition x delay: RT over all trials with a clear onset (caught or missed), and
    RT / MT / raw grab time over the trials that ended in a grab, with the share that did."""
    out = []
    who = sorted({t["participant"] for t in trials})
    for c in CONDS:
        for d in levels_of(trials):
            for p in who:
                ts = [t for t in trials if t["cond"] == c and t["delayMs"] == d and t["participant"] == p and t["use"]]
                if not ts:
                    continue
                clear = [t for t in ts if not t["exclude"] and t["rt_ms"] is not None]
                grab = [t for t in ts if t["use_rtmt"]]
                out.append({"participant": p, "cond": c, "delayMs": d, "used": len(ts),
                            "n_rt_all": len(clear), "rt_all_ms": median([t["rt_ms"] for t in clear]),
                            "n_grab": len(grab), "grab_share": len(grab) / len(clear) if clear else None,
                            "rt_grab_ms": median([t["rt_ms"] for t in grab]),
                            "mt_grab_ms": median([t["mt_ms"] for t in grab]),
                            "raw_grab_ms": median([t["raw_ms"] for t in grab])})
    return out


def timing_slopes(timing):
    """Least-squares slope over the delay (ms per 100 ms of delay) of each participant's medians."""
    out = []
    for c in CONDS:
        for p in sorted({r["participant"] for r in timing}):
            rs = [r for r in timing if r["cond"] == c and r["participant"] == p]
            if not rs:
                continue
            row = {"participant": p, "cond": c}
            for k in ("rt_all_ms", "rt_grab_ms", "mt_grab_ms", "raw_grab_ms"):
                s = M.slope([r["delayMs"] for r in rs], [r[k] for r in rs])
                row[k.replace("_ms", "_per100")] = None if s is None else 100 * s
            out.append(row)
    return out


def rating_rows(blocks):
    """Rating (1-5) per participant x task x delay (the mean if a delay was rated twice)."""
    out = {}
    for b in blocks:
        if b["rating"]:
            out.setdefault((b["participant"], b["task"], b["delayMs"]), []).append(b["rating"])
    return [{"participant": p, "task": t, "delayMs": d, "rating": float(np.mean(v))}
            for (p, t, d), v in sorted(out.items())]


def write_csv(rows, path):
    if not rows:
        return
    cols = list(rows[0])
    for r in rows:
        cols += [k for k in r if k not in cols]
    M.write_csv(rows, cols, path)


# ---------------------------------------------------------------- figures (Korean, for the report)

SERIES = {"A_first": "#257DE0", "A_moving": "#F47230", "B": "#00B894"}   # the poster's colors


def figures(success, timing, out, experimenter=None):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    for f in ("Malgun Gothic", "NanumGothic", "Noto Sans CJK KR"):
        if any(f == x.name for x in matplotlib.font_manager.fontManager.ttflist):
            plt.rcParams["font.family"] = f
            break
    plt.rcParams.update({"font.size": 8, "axes.unicode_minus": False})
    paths = []

    # success vs delay: pooled with Wilson intervals (thick), each participant (thin)
    fig, ax = plt.subplots(figsize=(3.3, 2.6), dpi=300)
    for i, c in enumerate(["A_moving", "B", "A_first"]):
        rs = sorted((r for r in success if r["participant"] == "all" and r["cond"] == c), key=lambda r: r["delayMs"])
        if not rs:
            continue
        x = np.array([r["delayMs"] for r in rs]) + (i - 1) * 1.6
        y = np.array([100 * r["success"] for r in rs])
        e = [y - [100 * r["lo"] for r in rs], [100 * r["hi"] for r in rs] - y]
        for p in sorted({r["participant"] for r in success if r["participant"] != "all"}):
            ps = sorted((r for r in success if r["participant"] == p and r["cond"] == c), key=lambda r: r["delayMs"])
            ax.plot([r["delayMs"] for r in ps], [100 * r["success"] for r in ps], color=SERIES[c], lw=0.6,
                    alpha=0.35, ls=":" if p == experimenter else "-")
        ax.errorbar(x, y, yerr=e, fmt="-o", color=SERIES[c], lw=1.5, ms=4, capsize=2, elinewidth=0.8,
                    label=f"{COND_KO[c]} (n={rs[0]['n']}/단계)")
    lv = sorted({r["delayMs"] for r in success})
    ax.set_xticks(lv)
    ax.set_xlabel("더한 손 지연 Δ (ms)")
    ax.set_ylabel("성공률 (%)")
    ax.set_ylim(0, 105)
    ax.grid(axis="y", color="#DDE3EA", lw=0.6)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    ax.legend(fontsize=6, frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2,
              columnspacing=0.8, handletextpad=0.4)
    fig.tight_layout(pad=0.3)
    paths.append(os.path.join(out, "fig_success.png"))
    fig.savefig(paths[-1])
    plt.close(fig)

    # task A moving sticks, from 0 ms: the grab the game judged (raw + delay), the real grab (RT + MT), MT, and
    # RT over every trial with a clear onset (caught or missed). Mean of the participant medians, bars = range.
    fig, ax = plt.subplots(figsize=(3.3, 2.5), dpi=300)
    rows = [r for r in timing if r["cond"] == "A_moving"]
    lv = sorted({r["delayMs"] for r in rows})

    def series(key, add_delay=False):
        m, lo, hi = [], [], []
        for d in lv:
            v = [r[key] + (d if add_delay else 0) for r in rows if r["delayMs"] == d and r[key] is not None]
            m.append(np.mean(v) if v else np.nan)
            lo.append(min(v) if v else np.nan)
            hi.append(max(v) if v else np.nan)
        return map(np.array, (m, lo, hi))

    for key, add, label, color, style in (("raw_grab_ms", True, "판정 잡기 (RT+MT+Δ)", "#14213D", "--o"),
                                          ("raw_grab_ms", False, "실제 잡기 (RT+MT)", "#14213D", "-o"),
                                          ("mt_grab_ms", False, "MT (잡은 시행)", "#F47230", "-s"),
                                          ("rt_all_ms", False, "RT (모든 시행)", "#5B6880", "-^")):
        m, lo, hi = series(key, add)
        ax.errorbar(lv, m, yerr=[m - lo, hi - m], fmt=style, color=color, lw=1.3, ms=3.5, capsize=2,
                    elinewidth=0.7, mfc="white" if style.startswith("--") else color, label=label)
    ax.set_xticks(lv)
    ax.set_ylim(0, 600)
    ax.set_xlabel("더한 손 지연 Δ (ms)")
    ax.set_ylabel("시간 (ms, 참가자 중앙값의 평균)")
    ax.grid(axis="y", color="#DDE3EA", lw=0.6)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    ax.legend(fontsize=6, frameon=False, loc="lower center", bbox_to_anchor=(0.5, 1.0), ncol=2,
              columnspacing=0.8, handletextpad=0.4)
    fig.tight_layout(pad=0.3)
    paths.append(os.path.join(out, "fig_timing.png"))
    fig.savefig(paths[-1])
    plt.close(fig)
    return paths


# ---------------------------------------------------------------- summary

def pct(v):
    return "-" if v is None else f"{100 * v:.0f}%"


def ms(v):
    return "-" if v is None else f"{v:.0f}"


def summary(blocks, success, shapes, timing, slopes, ratings, experimenter):
    L = ["# Main study summary (analysis/study.py)", ""]
    parts = sorted({b["participant"] for b in blocks})
    L.append(f"Participants: {', '.join(parts)}" + (f" ({experimenter} = the experimenter)" if experimenter else ""))
    L += ["", "## Blocks taken", "", "| participant | planned (of 8) | free blocks | delays |", "|---|---|---|---|"]
    for p in parts:
        bs = [b for b in blocks if b["participant"] == p]
        free = [f"{b['task']} {b['delayMs']}" for b in bs if not b["planBlock"]]
        L.append(f"| {p} | {sum(1 for b in bs if b['planBlock'])} | {', '.join(free) or '-'} | "
                 f"{', '.join(str(d) for d in sorted({b['delayMs'] for b in bs}))} |")
    L += ["", "## Success (every trial after practice; pooled k/n, Wilson 95%; mean and range of participants)", ""]
    lv = sorted({r["delayMs"] for r in success})
    L += ["| condition | " + " | ".join(f"{d} ms" for d in lv) + " |", "|---|" + "---|" * len(lv)]
    for c in CONDS:
        cells = []
        for d in lv:
            r = next((r for r in success if r["participant"] == "all" and r["cond"] == c and r["delayMs"] == d), None)
            cells.append("-" if not r else f"{pct(r['success'])} ({r['k']}/{r['n']}, {pct(r['lo'])}–{pct(r['hi'])}; "
                         f"P {pct(r['min_participant'])}–{pct(r['max_participant'])})")
        L.append(f"| {COND_KO[c]} | " + " | ".join(cells) + " |")
    L += ["", "## Shape of the success curve (pooled; AIC, lower is better, < 2 apart = no difference)", "",
          "| set | condition | flat | logistic (slope /100 ms) | step (cut, p_lo → p_hi) | best | slope LR p |",
          "|---|---|---|---|---|---|---|"]
    for s in shapes:
        L.append(f"| {s['set']} | {COND_KO[s['cond']]} | {s['aic_flat']:.1f} | {s['aic_logistic']:.1f} "
                 f"({s['b_per_100ms']:+.2f}) | {s['aic_step']:.1f} ({s['step_cut_ms']:.0f}/{s['step_cut_ms']:.0f}+, "
                 f"{pct(s['p_lo'])} → {pct(s['p_hi'])}) | {s['best']} | {s['p_slope']:.3f} |")
    L += ["", "## Task A moving sticks: timing (participant medians, ms)", "",
          "| participant | delay | RT all (n) | grabs / clear | RT grab | MT grab | raw grab |", "|---|---|---|---|---|---|---|"]
    for r in timing:
        if r["cond"] == "A_moving":
            L.append(f"| {r['participant']} | {r['delayMs']} | {ms(r['rt_all_ms'])} ({r['n_rt_all']}) | "
                     f"{r['n_grab']}/{r['n_rt_all']} | {ms(r['rt_grab_ms'])} | {ms(r['mt_grab_ms'])} | {ms(r['raw_grab_ms'])} |")
    L += ["", "## Slopes over the delay (ms per 100 ms of delay)", "",
          "| participant | condition | RT all | RT grab | MT grab | raw grab |", "|---|---|---|---|---|---|"]
    f = lambda v: "-" if v is None else f"{v:+.0f}"  # noqa: E731
    for s in slopes:
        L.append(f"| {s['participant']} | {COND_KO[s['cond']]} | {f(s['rt_all_per100'])} | {f(s['rt_grab_per100'])} | "
                 f"{f(s['mt_grab_per100'])} | {f(s['raw_grab_per100'])} |")
    L += ["", "## Ratings (1–5)", "", "| participant | task | " + " | ".join(f"{d}" for d in lv) + " |",
          "|---|---|" + "---|" * len(lv)]
    for p in parts:
        for t in ("A", "B"):
            vals = {r["delayMs"]: r["rating"] for r in ratings if r["participant"] == p and r["task"] == t}
            L.append(f"| {p} | {t} | " + " | ".join(f"{vals[d]:.0f}" if d in vals else "-" for d in lv) + " |")
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="data/ (or one participant folder)")
    ap.add_argument("-o", "--out", help="output folder (default analysis/tables/main)")
    ap.add_argument("--experimenter", help="participant id of the experimenter: results are also given without them")
    ap.add_argument("--with-pilot", action="store_true")
    ap.add_argument("--no-figures", action="store_true")
    a = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(__file__)), "tables", "main")
    os.makedirs(out, exist_ok=True)
    trials, blocks = collect(a.path, a.with_pilot)
    if not trials:
        print("no trials under", a.path)
        return 1
    parts = sorted({t["participant"] for t in trials})
    success = success_rows(trials)
    shapes = shape_rows(success, "all")
    if a.experimenter and a.experimenter in parts:
        rest = [p for p in parts if p != a.experimenter]
        success_wo = success_rows(trials, rest)
        shapes += shape_rows(success_wo, "without " + a.experimenter)
        write_csv(success_wo, os.path.join(out, "success_without_experimenter.csv"))
    timing = timing_rows(trials)
    slopes = timing_slopes(timing)
    ratings = rating_rows(blocks)
    write_csv(blocks, os.path.join(out, "blocks.csv"))
    write_csv(success, os.path.join(out, "success.csv"))
    write_csv(shapes, os.path.join(out, "shape.csv"))
    write_csv(timing, os.path.join(out, "timing.csv"))
    write_csv(slopes, os.path.join(out, "timing_slopes.csv"))
    write_csv(ratings, os.path.join(out, "ratings.csv"))
    text = summary(blocks, success, shapes, timing, slopes, ratings, a.experimenter)
    with open(os.path.join(out, "summary.md"), "w", encoding="utf-8") as fh:
        fh.write(text)
    if not a.no_figures:
        for p in figures(success, timing, out, a.experimenter):
            print("figure", p)
    print(text)
    print("tables ->", out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
