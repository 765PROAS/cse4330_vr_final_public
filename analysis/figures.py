"""Figures 1-4 of the poster and the report (implementation plan §8.2), from the same numbers as metrics.py.

    python analysis/figures.py data/pilot              -> analysis/figures/pilot/fig1..4.png + overview.png
    python analysis/figures.py data                    main study (pilot left out), analysis/figures/main/
    python analysis/figures.py <path> -o <dir>         figures into <dir>
    python analysis/figures.py <path> --pdf            also PDF (vector, for the A1 poster)

    1  success rate vs delay: A first stick, A moving sticks, B. Thin line per participant, thick mean
    2  delay cost vs delay: how much longer the person took to the real grip than at 0 ms
       (metrics.py cost_ms); 0 = the delay only adds itself
    3  median RT + MT + delay, stacked, per condition and delay (hypothesis: only MT grows)
    4  task B per throw: how far the called tip moves during the delay |v_tip| x delay vs the miss dCalled
overview.png puts the four side by side for a quick look after a pilot.

Labels are in English (poster and report text; no Korean font needed).
Colors: one fixed color per condition in every figure (blue A first, orange A moving, aqua B);
the delay levels in figure 4 use one blue ramp, light to dark.
"""
import argparse
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import metrics as M  # noqa: E402

COLOR = {"A_first": "#257de0", "A_moving": "#f47230", "B": "#00b894"}
LABEL = {"A_first": "A: first stick", "A_moving": "A: moving sticks", "B": "B: three-color catch"}
DELAY_RAMP = {0: "#84b9f3", 25: "#338ced", 50: "#1b64be", 100: "#0e3d7e"}
INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
SEG = {"rt": "#1757ac", "mt": "#6aabf1", "delay": "#d9d9d9"}


def style(ax):
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    for s in ("left", "bottom"):
        ax.spines[s].set_color(INK2)
    ax.tick_params(colors=INK2, labelsize=9)
    ax.yaxis.grid(True, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)
    ax.xaxis.label.set_color(INK2)
    ax.yaxis.label.set_color(INK2)
    ax.title.set_color(INK)


def delay_axis(ax):
    ax.set_xticks(M.LEVELS)
    ax.set_xlim(-8, 108)
    ax.set_xlabel("added hand delay (ms)")


def lines_by_participant(ax, res, key, scale=1.0):
    """Thin line per participant, thick mean line with markers and a direct label at its right end."""
    conds = res["conditions"]
    drawn = []
    for c in M.CONDS:
        for p in sorted({r["participant"] for r in conds}):
            pts = [(r["delayMs"], r[key] * scale) for r in conds
                   if r["participant"] == p and r["cond"] == c and r[key] is not None]
            if len(pts) > 1 and len({r["participant"] for r in conds}) > 1:
                ax.plot(*zip(*pts), color=COLOR[c], linewidth=1, alpha=0.35, zorder=2)
        pts = [(r["delayMs"], r[key] * scale) for r in res["group"] if r["cond"] == c and r[key] is not None]
        if not pts:
            continue
        x, y = zip(*pts)
        ax.plot(x, y, color=COLOR[c], linewidth=2, marker="o", markersize=6, markeredgecolor="white",
                markeredgewidth=1.5, label=LABEL[c], zorder=3)
        drawn.append((c, x[-1], y[-1]))
    # direct labels at the right end, nudged apart
    drawn.sort(key=lambda t: t[2])
    lo, hi = ax.get_ylim()
    gap, last = 0.06 * (hi - lo), None
    for c, x, y in drawn:
        yy = y if last is None else max(y, last + gap)
        ax.annotate(LABEL[c].split(":")[0] + (" first" if c == "A_first" else " moving" if c == "A_moving" else ""),
                    (x, y), xytext=(x + 3, yy), textcoords="data", fontsize=8, color=INK2, va="center")
        last = yy
    return drawn


def fig1(ax, res):
    lines_by_participant(ax, res, "success", 100)
    delay_axis(ax)
    ax.set_ylim(0, 105)
    ax.set_ylabel("success rate (%)")
    ax.set_title("1  Success rate", loc="left", fontsize=11)
    ax.legend(frameon=False, fontsize=8, loc="best")


def fig2(ax, res):
    lines_by_participant(ax, res, "cost_ms")
    delay_axis(ax)
    ax.axhline(0, color=INK2, linewidth=1, linestyle=(0, (4, 3)), zorder=1)
    ax.annotate("additive: grab time grows by the delay only", (0, 0), xytext=(2, 4), textcoords="offset points",
                fontsize=8, color=INK2)
    ax.set_ylabel("delay cost (ms)\nmedian (RT+MT) at Δ − at 0 ms")
    ax.set_title("2  Cost beyond the delay itself", loc="left", fontsize=11)
    ax.legend(frameon=False, fontsize=8, loc="best")


def fig3(ax, res):
    g = {(r["cond"], r["delayMs"]): r for r in res["group"]}
    xs, ticks, w = [], [], 0.8
    x0 = 0
    for c in M.CONDS:
        lv = [d for d in M.LEVELS if (c, d) in g]
        if not lv:
            continue
        for d in lv:
            r = g[(c, d)]
            rt, mt = r["rt_ms"] or 0, r["mt_ms"] or 0
            kw = dict(width=w, edgecolor="white", linewidth=2)
            ax.bar(x0, rt, color=SEG["rt"], label="reaction time (RT)" if not xs else None, **kw)
            ax.bar(x0, mt, bottom=rt, color=SEG["mt"], label="movement time (MT)" if not xs else None, **kw)
            ax.bar(x0, d, bottom=rt + mt, color=SEG["delay"], hatch="///" if d else None,
                   label="added delay Δ" if not xs else None, **kw)
            xs.append(x0)
            ticks.append(f"{d}")
            x0 += 1
        ax.annotate(LABEL[c], ((x0 - len(lv) + x0 - 1) / 2, 0), xytext=(0, -30), textcoords="offset points",
                    ha="center", fontsize=8, color=INK, fontweight="bold",
                    xycoords=("data", "axes fraction"))
        x0 += 0.8
    ax.set_xticks(xs)
    ax.set_xticklabels(ticks)
    ax.set_xlabel("Δ (ms) per condition", labelpad=22)
    ax.set_ylabel("time from the stimulus (ms)")
    ax.set_title("3  Grab time = RT + MT + Δ (medians)", loc="left", fontsize=11)
    ax.legend(frameon=False, fontsize=8, loc="upper left", ncol=3)
    top = max([(g[k]["rt_ms"] or 0) + (g[k]["mt_ms"] or 0) + k[1] for k in g] or [1])
    ax.set_ylim(0, top * 1.18)


def fig4(ax, res):
    ts = [t for t in res["trials"] if t["cond"] == "B" and t["use"] and t["pred_err_cm"] is not None
          and t["dCalled_cm"] is not None]
    for d in M.LEVELS:
        pts = [(t["pred_err_cm"], t["dCalled_cm"]) for t in ts if t["delayMs"] == d]
        if pts:
            ax.scatter(*zip(*pts), s=36, color=DELAY_RAMP[d], edgecolor="white", linewidth=1.2, label=f"{d} ms",
                       zorder=3)
    lim = max([max(a, b) for a, b in ((t["pred_err_cm"], t["dCalled_cm"]) for t in ts)] or [10]) * 1.08
    ax.plot([0, lim], [0, lim], color=INK2, linewidth=1, linestyle=(0, (4, 3)), zorder=1)
    ax.annotate("y = x", (lim, lim), xytext=(-28, -12), textcoords="offset points", fontsize=8, color=INK2)
    ax.set_xlim(0, lim)
    ax.set_ylim(0, lim)
    ax.set_xlabel("|v_tip| × Δ: tip travel during the delay (cm)")
    ax.set_ylabel("distance hand – called tip at the grab (cm)")
    ax.set_title("4  Task B: miss vs. tip travel", loc="left", fontsize=11)
    ax.legend(title="Δ", frameon=False, fontsize=8, title_fontsize=8, loc="upper left")


FIGS = [("fig1_success", fig1, (5.2, 3.8)), ("fig2_cost", fig2, (5.2, 3.8)),
        ("fig3_rt_mt", fig3, (7.0, 4.0)), ("fig4_tip", fig4, (4.6, 4.2))]


def draw_all(res, out, pdf=False, note=""):
    os.makedirs(out, exist_ok=True)
    paths = []
    for name, fn, size in FIGS:
        fig, ax = plt.subplots(figsize=size, dpi=200)
        style(ax)
        fn(ax, res)
        fig.tight_layout()
        for ext in (("png", "pdf") if pdf else ("png",)):
            p = os.path.join(out, f"{name}.{ext}")
            fig.savefig(p, facecolor="white")
            paths.append(p)
        plt.close(fig)
    fig, axs = plt.subplots(2, 2, figsize=(13, 9), dpi=120)
    for ax, (_, fn, _) in zip(axs.flat, FIGS):
        style(ax)
        fn(ax, res)
    n_p = len({t["participant"] for t in res["trials"]})
    fig.suptitle(f"overview: {n_p} participant(s), {sum(t['use'] for t in res['trials'])} trials used{note}",
                 x=0.01, ha="left", fontsize=11, color=INK2)
    fig.tight_layout()
    p = os.path.join(out, "overview.png")
    fig.savefig(p, facecolor="white")
    plt.close(fig)
    return paths + [p]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="a session folder, a participant folder (data/pilot, data/P3) or data/")
    ap.add_argument("-o", "--out", help="output folder (default analysis/figures/<pilot|P3|main|session>)")
    ap.add_argument("--with-pilot", action="store_true", help="with data/ : keep the pilot sessions")
    ap.add_argument("--pdf", action="store_true", help="also save PDF")
    a = ap.parse_args(argv)
    res = M.collect(a.path, a.with_pilot)
    if not res["dirs"]:
        sys.exit(f"no session (trials.jsonl) under {a.path}")
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(__file__)), "figures", M.label_of(a.path))
    for p in draw_all(res, out, a.pdf, f" ({M.label_of(a.path)})"):
        print(p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
