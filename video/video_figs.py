"""Result figures for the one-minute video, with Korean labels (2026-12-03).

    python video/video_figs.py [export/pilot_20261203] [-o video/out/figs]

Reads the folder written by analysis/export.py and draws three 16:9 pictures:
    success.png  success rate over every trial after practice (before the exclusions of plan 8.1),
                 per condition and delay
    rtmt.png     task A moving sticks: median RT + MT + delay, stacked
    rating.png   "did the hand feel late?" (1-5) per task and delay
Colors are those of analysis/figures.py.
"""
import argparse
import csv
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt                    # noqa: E402
from matplotlib import font_manager                # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DELAYS = [0, 25, 50, 100]
COLORS = {"A_first": "#257de0", "A_moving": "#f47230", "B": "#00b894"}
NAMES = {"A_first": "과제 A 첫 막대", "A_moving": "과제 A 이동 막대", "B": "과제 B 3색 캐치"}
INK, INK2, GRID = "#1b2230", "#5b6880", "#dde3ec"


def korean_font():
    for p in ("C:/Windows/Fonts/malgun.ttf", "/mnt/c/Windows/Fonts/malgun.ttf"):
        if os.path.exists(p):
            font_manager.fontManager.addfont(p)
            return font_manager.FontProperties(fname=p).get_name()
    return None


def rows(path):
    with open(path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(v):
    return float(v) if v not in ("", None) else None


def style(ax):
    for k in ("top", "right"):
        ax.spines[k].set_visible(False)
    for k in ("left", "bottom"):
        ax.spines[k].set_color(INK2)
    ax.tick_params(colors=INK2, labelsize=20)
    ax.grid(axis="y", color=GRID, linewidth=1)
    ax.set_axisbelow(True)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("export", nargs="?", default=os.path.join(ROOT, "export", "pilot_20261203"))
    ap.add_argument("-o", "--out", default=os.path.join(HERE, "out", "figs"))
    a = ap.parse_args()
    fam = korean_font()
    if fam:
        plt.rcParams["font.family"] = fam
    plt.rcParams["axes.unicode_minus"] = False
    os.makedirs(a.out, exist_ok=True)
    trials = rows(os.path.join(a.export, "A", "trials.csv")) + rows(os.path.join(a.export, "B", "trials.csv"))
    group = {(g["cond"], int(float(g["delayMs"]))): g for t in ("A", "B")
             for g in rows(os.path.join(a.export, t, "group.csv"))}

    # 1. success over every trial after practice
    fig, ax = plt.subplots(figsize=(16, 9), dpi=120)
    style(ax)
    for c in ("A_first", "A_moving", "B"):
        ys = []
        for d in DELAYS:
            xs = [t["success"] == "True" for t in trials
                  if t["cond"] == c and int(float(t["delayMs"])) == d and t["practice"] != "True"]
            ys.append(100 * sum(xs) / len(xs) if xs else None)
        ax.plot(DELAYS, ys, color=COLORS[c], linewidth=5, marker="o", markersize=14, label=NAMES[c])
        dy = {"A_first": 0, "A_moving": 14, "B": -14}[c]       # the 100 ms ends of A moving and B are close
        ax.annotate(f"{ys[-1]:.0f}%", (DELAYS[-1], ys[-1]), xytext=(14, dy), textcoords="offset points",
                    fontsize=22, color=INK, va="center")
    ax.set_xticks(DELAYS)
    ax.set_ylim(0, 105)
    ax.set_xlabel("손에 더한 지연 (ms)", fontsize=24, color=INK2)
    ax.set_ylabel("성공률 (%)", fontsize=24, color=INK2)
    ax.set_title("지연에 따른 성공률 (연습 제외 모든 시행)", fontsize=30, color=INK, loc="left", pad=20)
    ax.legend(frameon=False, fontsize=22, loc="lower left")
    fig.tight_layout()
    fig.savefig(os.path.join(a.out, "success.png"), facecolor="white")
    plt.close(fig)

    # 2. task A moving sticks: RT + MT + delay
    fig, ax = plt.subplots(figsize=(16, 9), dpi=120)
    style(ax)
    rt = [num(group[("A_moving", d)]["rt_ms"]) for d in DELAYS]
    mt = [num(group[("A_moving", d)]["mt_ms"]) for d in DELAYS]
    x = range(len(DELAYS))
    ax.bar(x, rt, width=0.6, color="#1b64be", label="반응 시간 RT", edgecolor="white", linewidth=2)
    ax.bar(x, mt, width=0.6, bottom=rt, color="#84b9f3", label="이동 시간 MT", edgecolor="white", linewidth=2)
    ax.bar(x, DELAYS, width=0.6, bottom=[r + m for r, m in zip(rt, mt)], color="#c9ced6", label="더한 지연 Δ",
           edgecolor="white", linewidth=2, hatch="//")
    for i, (r, m) in enumerate(zip(rt, mt)):
        ax.text(i, r / 2, f"{r:.0f}", ha="center", va="center", fontsize=22, color="white")
        ax.text(i, r + m / 2, f"{m:.0f}", ha="center", va="center", fontsize=22, color=INK)
    ax.set_xticks(list(x), [f"{d} ms" for d in DELAYS])
    ax.set_ylabel("자극부터 걸린 시간 (ms, 중앙값)", fontsize=24, color=INK2)
    ax.set_title("과제 A 이동 막대: 잡기 시간 = RT + MT + Δ", fontsize=30, color=INK, loc="left", pad=20)
    ax.legend(frameon=False, fontsize=22, loc="upper left", ncol=3)
    ax.set_ylim(0, 700)
    fig.tight_layout()
    fig.savefig(os.path.join(a.out, "rtmt.png"), facecolor="white")
    plt.close(fig)

    # 3. rating
    fig, ax = plt.subplots(figsize=(16, 9), dpi=120)
    style(ax)
    for c, name, col in (("A_moving", "과제 A", COLORS["A_moving"]), ("B", "과제 B", COLORS["B"])):
        ys = [num(group[(c, d)]["rating"]) for d in DELAYS]
        ax.plot(DELAYS, ys, color=col, linewidth=5, marker="o", markersize=14, label=name)
    ax.set_xticks(DELAYS)
    ax.set_yticks([1, 2, 3, 4, 5])
    ax.set_ylim(0.5, 5.5)
    ax.set_xlabel("손에 더한 지연 (ms)", fontsize=24, color=INK2)
    ax.set_ylabel("1 = 전혀 아님 · 5 = 매우", fontsize=24, color=INK2)
    ax.set_title("“손이 늦게 느껴졌나요?” (블록마다 1–5점)", fontsize=30, color=INK, loc="left", pad=20)
    ax.legend(frameon=False, fontsize=22, loc="upper left")
    fig.tight_layout()
    fig.savefig(os.path.join(a.out, "rating.png"), facecolor="white")
    plt.close(fig)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
