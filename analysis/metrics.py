"""Per-trial and per-condition measures, and the pilot / rehearsal verdict (implementation plan §8.1, §9.3).

    python analysis/metrics.py data/pilot                 -> analysis/tables/pilot/*.csv + verdict
    python analysis/metrics.py data/pilot/<session>       one session (tables/<session>/)
    python analysis/metrics.py data                       main study: every participant, pilot left out
    python analysis/metrics.py data --with-pilot          ... with the pilot sessions
    python analysis/metrics.py <path> -o <dir>            tables into <dir>
    python analysis/metrics.py <path> --no-delay-check    skip check_delay (faster)

Conditions: task A first stick (A_first), task A moving sticks (A_moving), task B (B), each x delay
0 / 25 / 50 / 100 ms.

Per trial (onset.py gives RT / MT / status):
    success   task A: the stick was caught. Task B: outcome 'success' (right color, in reach)
    grab_ms   t_grab,delayed - t_s = RT + MT + delay (+ up to one frame, implementation_how §8.10)
    exclusion plan §8.1: practice trials, lost tracking, RT < 100 ms (anticipatory) and task B throws
              left before the call (early) are left out of everything; trials whose movement onset
              was not clear (ambiguous_*, no_rest) only of RT / MT.
Per participant x condition x delay (plan §8.1 step 2): trial count, success rate, MEDIAN grab time /
RT / MT, the delay cost, the mean rating of the blocks.
    cost_ms   the delay cost of figure 2 (plan §8.2): how much longer the PERSON took than at 0 ms,
              median raw(delay) - median raw(0), raw = t_grab,raw - t_s = RT + MT. 0 = the delay only
              adds itself; above 0 = it costs more than itself
    cost_nominal_ms  the plan's form, median grab(delay) - median grab(0) - delay. It also holds the
              frame rounding of the shown grip (up to one frame: +2.8 / +5.6 / +11.1 ms at 25 / 50 /
              100 ms and 72 Hz, implementation_how §8.10), which is the system's, not the person's
Group (over participants): mean and spread of the participant values.

Outputs (no personal data; plan §1: commit them):
    trials.csv       one row per trial
    conditions.csv   one row per participant x condition x delay
    group.csv        one row per condition x delay: mean over participants
    exclusions.csv   left-out trials per condition x delay and reason (plan §8.1)
The verdict printed at the end is what to decide right after a pilot or rehearsal (plan §9.3, §6.4).
"""
import argparse
import csv
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from load import read_jsonl, session_dirs  # noqa: E402
import onset  # noqa: E402

LEVELS = [0, 25, 50, 100]
CONDS = ["A_first", "A_moving", "B"]
COND_NAMES = {"A_first": "task A first stick", "A_moving": "task A moving sticks", "B": "task B"}
EXCLUDE_ALL = ("practice", "track_loss", "anticipatory", "early")   # plan §8.1: out of every measure
EXCLUDE_RTMT = ("ambiguous", "no_rest")                             # plan §6.3: out of RT / MT only
# pilot targets (plan §9.3, §6.4)
SUCCESS_LO, SUCCESS_HI = 0.80, 0.90   # success at 0 ms
DROP_MIN = 0.10                       # success should fall by at least 10 points at 100 ms
AMBIGUOUS_MAX = 0.20                  # unclear onsets of moving sticks
GUESS_MAX = 0.10                      # anticipatory / early
TRACK_LOSS_MAX = 0.05
PLANNED_BLOCKS = 8                    # 2 tasks x 4 delays per participant


def cond_of(rec):
    if rec.get("task") == "A":
        return "A_first" if rec.get("order") == 0 else "A_moving"
    return "B"


def exclusion(row):
    """'' (kept), a reason in EXCLUDE_ALL (left out of everything) or one in EXCLUDE_RTMT (RT / MT only)."""
    if row["practice"]:
        return "practice"
    st = row["status"] or ""
    if row["trackLoss"] or st == "track_loss":
        return "track_loss"
    if st == "anticipatory":
        return "anticipatory"
    if st == "early" or row.get("early"):
        return "early"
    if st.startswith("ambiguous"):
        return "ambiguous"
    if st == "no_rest":
        return "no_rest"
    return ""


def session_trials(path):
    """One row per trial record of a session: the trial record joined with its onset.py row."""
    recs = [r for r in read_jsonl(os.path.join(path, "trials.jsonl")) if not r.get("type")]
    orows = onset.session_onsets(path)          # same order as the records (load.load_session)
    out = []
    for rec, o in zip(recs, orows):
        cond = cond_of(rec)
        vt = rec.get("vTip")
        vtip = float(np.linalg.norm(vt)) if vt else None
        delay = rec.get("delayMs")
        row = {
            "participant": str(o["participant"]), "session": o["session"], "block": rec.get("block"),
            "planBlock": rec.get("planBlock"), "task": rec.get("task"), "cond": cond, "delayMs": delay,
            "trial": rec.get("trial"), "practice": bool(rec.get("practice")),
            "success": bool(rec.get("caught")) if rec.get("task") == "A" else rec.get("outcome") == "success",
            "outcome": rec.get("outcome") if rec.get("task") == "B" else ("caught" if rec.get("caught") else "missed"),
            "grab_ms": o["grab_ms"],
            "raw_ms": (o["t_grab_raw"] - o["t_s"]) if (o["t_grab_raw"] is not None and o["t_s"] is not None) else None,
            "rt_ms": o["rt_ms"], "mt_ms": o["mt_ms"], "status": o["status"],
            "trackLoss": bool(rec.get("trackLoss")), "early": bool(rec.get("early")),
            # task B, plan §8.2 figure 4: how far the called tip moves during the delay, and the miss
            "vtip": vtip,
            "pred_err_cm": vtip * delay / 10.0 if (vtip is not None and delay is not None) else None,
            "dCalled_cm": rec["dCalled"] * 100 if rec.get("dCalled") is not None else None,
        }
        row["exclude"] = exclusion(row)
        row["use"] = row["exclude"] not in EXCLUDE_ALL
        row["use_rtmt"] = row["use"] and not row["exclude"] and o["use_rtmt"]
        out.append(row)
    return out


def session_ratings(path):
    """{(task 'A' | 'B', delayMs): [ratings]} from block_end lines and later 'rating' lines (plan §7.2)."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    starts = {r["block"]: r for r in lines if r.get("type") == "block_start"}
    got = {}
    for r in lines:
        if r.get("type") in ("block_end", "rating") and r.get("rating"):
            got[r["block"]] = r["rating"]              # a later 'rating' line wins
    out = {}
    for b, v in got.items():
        st = starts.get(b)
        if st:
            key = ("A" if st.get("task") == "sticks" else "B", st.get("delayMs"))
            out.setdefault(key, []).append(v)
    return out


def session_blocks(path):
    """Planned blocks of the session that ran to the end: [(planBlock, task, delay)]."""
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    starts = {r["block"]: r for r in lines if r.get("type") == "block_start"}
    out = []
    for r in lines:
        if r.get("type") == "block_end" and r.get("complete") and r.get("planBlock"):
            st = starts.get(r["block"], {})
            out.append((r["planBlock"], st.get("task"), st.get("delayMs"), bool(st.get("matchesPlan"))))
    return out


def median(xs):
    xs = [x for x in xs if x is not None and not (isinstance(x, float) and math.isnan(x))]
    return float(np.median(xs)) if xs else None


def conditions(trials, ratings=None):
    """Rows per participant x condition x delay (see the module text). ratings: {participant: {(task, delay): [..]}}."""
    ratings = ratings or {}
    rows = []
    parts = sorted({t["participant"] for t in trials})
    for p in parts:
        for c in CONDS:
            base = base_raw = None
            for d in LEVELS:
                ts = [t for t in trials if t["participant"] == p and t["cond"] == c and t["delayMs"] == d]
                if not ts:
                    continue
                use = [t for t in ts if t["use"]]
                rtmt = [t for t in use if t["use_rtmt"]]
                g = median([t["grab_ms"] for t in use])
                graw = median([t["raw_ms"] for t in use])
                rs = ratings.get(p, {}).get(("A" if c.startswith("A") else "B", d), [])
                row = {"participant": p, "cond": c, "delayMs": d, "trials": len(ts), "used": len(use),
                       "used_rtmt": len(rtmt),
                       "success": (sum(t["success"] for t in use) / len(use)) if use else None,
                       "grab_ms": g, "raw_ms": graw, "rt_ms": median([t["rt_ms"] for t in rtmt]),
                       "mt_ms": median([t["mt_ms"] for t in rtmt]),
                       "rating": float(np.mean(rs)) if rs else None}
                for reason in EXCLUDE_ALL + EXCLUDE_RTMT:
                    row["n_" + reason] = sum(t["exclude"] == reason for t in ts)
                if d == 0:
                    base, base_raw = g, graw
                row["cost_ms"] = (graw - base_raw) if (graw is not None and base_raw is not None) else None
                row["cost_nominal_ms"] = (g - base - d) if (g is not None and base is not None) else None
                rows.append(row)
    return rows


GROUP_KEYS = ["success", "grab_ms", "raw_ms", "rt_ms", "mt_ms", "cost_ms", "cost_nominal_ms", "rating"]


def group(conds):
    """Mean (and SD, min, max) over participants per condition x delay."""
    out = []
    for c in CONDS:
        for d in LEVELS:
            rs = [r for r in conds if r["cond"] == c and r["delayMs"] == d]
            if not rs:
                continue
            row = {"cond": c, "delayMs": d, "participants": len(rs), "used": sum(r["used"] for r in rs)}
            for k in GROUP_KEYS:
                v = [r[k] for r in rs if r[k] is not None]
                row[k] = float(np.mean(v)) if v else None
                row[k + "_sd"] = float(np.std(v, ddof=1)) if len(v) > 1 else None
                row[k + "_min"] = float(min(v)) if v else None
                row[k + "_max"] = float(max(v)) if v else None
            out.append(row)
    return out


def exclusions(trials):
    """Left-out trial counts per condition x delay (plan §8.1: report them)."""
    out = []
    for c in CONDS:
        for d in LEVELS:
            ts = [t for t in trials if t["cond"] == c and t["delayMs"] == d]
            if not ts:
                continue
            row = {"cond": c, "delayMs": d, "trials": len(ts), "kept": sum(t["use"] for t in ts),
                   "kept_rtmt": sum(t["use_rtmt"] for t in ts)}
            for reason in EXCLUDE_ALL + EXCLUDE_RTMT:
                row[reason] = sum(t["exclude"] == reason for t in ts)
            out.append(row)
    return out


def slope(xs, ys):
    """Least-squares slope of ys on xs (None with fewer than 2 points)."""
    pts = [(x, y) for x, y in zip(xs, ys) if y is not None]
    if len(pts) < 2 or len({x for x, _ in pts}) < 2:
        return None
    x, y = np.array(pts, dtype=float).T
    return float(np.polyfit(x, y, 1)[0])


def collect(path, with_pilot=False):
    """Everything from the sessions under path: (trials, conditions, group, exclusions, ratings, blocks)."""
    dirs = session_dirs(path)
    if not with_pilot and "pilot" not in os.path.normpath(path).split(os.sep):
        dirs = [d for d in dirs if "pilot" not in os.path.normpath(d).split(os.sep)]
    trials, ratings, blocks = [], {}, {}
    for d in dirs:
        ts = session_trials(d)
        trials += ts
        p = ts[0]["participant"] if ts else os.path.basename(os.path.dirname(d))
        for k, v in session_ratings(d).items():
            ratings.setdefault(p, {}).setdefault(k, []).extend(v)
        blocks.setdefault(p, []).extend(session_blocks(d))
    conds = conditions(trials, ratings)
    return {"dirs": dirs, "trials": trials, "conditions": conds, "group": group(conds),
            "exclusions": exclusions(trials), "blocks": blocks}


TRIAL_COLS = ["participant", "session", "block", "planBlock", "task", "cond", "delayMs", "trial", "practice",
              "success", "outcome", "grab_ms", "raw_ms", "rt_ms", "mt_ms", "status", "exclude", "use", "use_rtmt",
              "vtip", "pred_err_cm", "dCalled_cm"]
COND_COLS = ["participant", "cond", "delayMs", "trials", "used", "used_rtmt", "success", "grab_ms", "raw_ms", "rt_ms",
             "mt_ms", "cost_ms", "cost_nominal_ms", "rating"] + ["n_" + r for r in EXCLUDE_ALL + EXCLUDE_RTMT]
GROUP_COLS = ["cond", "delayMs", "participants", "used"] + [k + s for k in GROUP_KEYS for s in ("", "_sd", "_min", "_max")]
EXCL_COLS = ["cond", "delayMs", "trials", "kept", "kept_rtmt"] + list(EXCLUDE_ALL + EXCLUDE_RTMT)


def write_csv(rows, cols, path):
    def f(v):
        if isinstance(v, float):
            return f"{v:.4f}"
        return "" if v is None else v
    with open(path, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=cols)
        w.writeheader()
        for r in rows:
            w.writerow({k: f(r.get(k)) for k in cols})


def label_of(path):
    """Name of the output folder: the folder given (pilot, P3, a session), 'main' for the whole data/."""
    name = os.path.basename(os.path.normpath(path))
    return "main" if name == "data" else name


def write_tables(res, out):
    os.makedirs(out, exist_ok=True)
    write_csv(res["trials"], TRIAL_COLS, os.path.join(out, "trials.csv"))
    write_csv(res["conditions"], COND_COLS, os.path.join(out, "conditions.csv"))
    write_csv(res["group"], GROUP_COLS, os.path.join(out, "group.csv"))
    write_csv(res["exclusions"], EXCL_COLS, os.path.join(out, "exclusions.csv"))


# ---------------------------------------------------------------- verdict (printed in Korean for the experimenter)

def pct(v):
    return "-" if v is None else f"{100 * v:.0f}%"


def ms(v):
    return "-" if v is None else f"{v:.0f}"


def num(v, d=2, sign=False):
    return "-" if v is None else (f"{v:+.{d}f}" if sign else f"{v:.{d}f}")


def verdict(res, delay_rows=None):
    """Lines of the pilot / rehearsal verdict and a list of (item, ok or None) for the summary."""
    L, marks = [], []
    g = {(r["cond"], r["delayMs"]): r for r in res["group"]}
    tr = res["trials"]

    def mark(item, ok, text):
        marks.append((item, ok))
        L.append(f"  [{'OK ' if ok else ('-- ' if ok is None else '!! ')}] {text}")

    L.append("조건별 값 (참가자 중앙값의 평균; 시간 ms)")
    L.append("  조건                    지연   시행  성공률   잡기   RT    MT   지연손해  평점")
    for c in CONDS:
        for d in LEVELS:
            r = g.get((c, d))
            if r:
                L.append(f"  {COND_NAMES[c]:<22} {d:>4}  {r['used']:>5}  {pct(r['success']):>5}  {ms(r['grab_ms']):>5} "
                         f"{ms(r['rt_ms']):>5} {ms(r['mt_ms']):>5}  {ms(r['cost_ms']):>7}  "
                         f"{num(r['rating'], 1)}")
    L.append("")
    L.append("판정")
    # 1. blocks
    for p, bl in sorted(res["blocks"].items()):
        done = {b[0] for b in bl if b[3]}
        mark("blocks", len(done) >= PLANNED_BLOCKS if done else None,
             f"참가자 {p}: 계획 블록 {len(done)}/{PLANNED_BLOCKS}개 끝까지 진행"
             + (f" (빠진 블록 {sorted(set(range(1, PLANNED_BLOCKS + 1)) - done)})" if done and len(done) < PLANNED_BLOCKS else "")
             + ("" if done else " (계획 블록 기록 없음: 자유 블록만 있음)"))
    # 2. delay check
    if delay_rows is not None:
        bad = [r for r in delay_rows if not r["ok"]]
        mark("delay", not bad and bool(delay_rows),
             f"지연 검증: {len(delay_rows) - len(bad)}/{len(delay_rows)} 블록 통과 (실측 추가 지연 = 설정 ± 2 ms)"
             + (f", 실패 블록 {[(r['session'], r['block']) for r in bad]}" if bad else ""))
        lost = max((r["track_loss_pct"] or 0) for r in delay_rows) if delay_rows else 0
        drop = max((r["dropped_pct"] or 0) for r in delay_rows) if delay_rows else 0
        mark("frames", drop <= 5, f"끊긴 프레임 최대 {drop:.1f}% (블록 중 가장 나쁜 값, 5% 이하 권장), 손 추적 손실 최대 {lost:.1f}%")
    # 3. success at 0 ms, drop at 100 ms
    for c in CONDS:
        r0, r100 = g.get((c, 0)), g.get((c, 100))
        if not r0 or r0["success"] is None:
            continue
        s0 = r0["success"]
        ok = SUCCESS_LO <= s0 <= SUCCESS_HI
        hint = "" if ok else (" → 너무 어려움: 막대 간격·낙하 간격 늘리기 / 체공 시간 늘리기" if s0 < SUCCESS_LO
                              else " → 너무 쉬움(천장): 낙하 간격 줄이기 / 판정 반경 줄이기")
        mark("success0", ok, f"{COND_NAMES[c]}: 0 ms 성공률 {pct(s0)} (목표 {pct(SUCCESS_LO)}–{pct(SUCCESS_HI)}){hint}")
        if r100 and r100["success"] is not None:
            fall = s0 - r100["success"]
            mark("drop100", fall >= DROP_MIN, f"{COND_NAMES[c]}: 100 ms에서 성공률 {pct(r100['success'])}, "
                 f"{100 * fall:+.0f}%p 차이 (목표: {100 * DROP_MIN:.0f}%p 이상 떨어짐)")
    # 4. onset quality (plan §6.4): unclear onsets of moving sticks; guesses; tracking
    mv = [t for t in tr if t["cond"] == "A_moving" and not t["practice"]]
    if mv:
        amb = sum(t["exclude"] in EXCLUDE_RTMT for t in mv) / len(mv)
        mark("ambiguous", amb <= AMBIGUOUS_MAX, f"과제 A 이동 막대의 움직임 시작 불명 {pct(amb)} ({len(mv)}개 중; 기준 "
             f"{pct(AMBIGUOUS_MAX)} 이하. 넘으면 낙하 간격을 늘리거나 '손이 멈출 때까지 다음 낙하 미루기', 계획서 §6.4)")
    for task, name in (("A", "과제 A"), ("B", "과제 B")):
        ts = [t for t in tr if t["task"] == task and not t["practice"]]
        if not ts:
            continue
        guess = sum(t["exclude"] in ("anticipatory", "early") for t in ts) / len(ts)
        lost = sum(t["exclude"] == "track_loss" for t in ts) / len(ts)
        mark("guess", guess <= GUESS_MAX, f"{name}: 예측 출발(RT < 100 ms{' 또는 호출 전 출발' if task == 'B' else ''}) "
             f"{pct(guess)} (기준 {pct(GUESS_MAX)} 이하)")
        mark("track", lost <= TRACK_LOSS_MAX, f"{name}: 추적 손실 시행 {pct(lost)} (기준 {pct(TRACK_LOSS_MAX)} 이하)")
    # 5. hypothesis: RT flat, MT rises (reported, not a pass/fail; plan §6.1)
    L.append("")
    L.append("가설 확인 (판정이 아니라 참고: 반응 시간은 지연과 무관, 이동 시간만 늘어남)")
    for c in CONDS:
        rows = [g.get((c, d)) for d in LEVELS]
        xs = [d for d, r in zip(LEVELS, rows) if r]
        if len(xs) < 2:
            continue
        rs = [r for r in rows if r]
        srt, smt = slope(xs, [r["rt_ms"] for r in rs]), slope(xs, [r["mt_ms"] for r in rs])
        c100 = g.get((c, 100))
        L.append(f"  {COND_NAMES[c]:<22} 지연 1 ms당 RT {num(srt, sign=True)} ms, MT {num(smt, sign=True)} ms; "
                 f"100 ms의 지연 손해 {ms(c100['cost_ms']) if c100 else '-'} ms (0 = 지연만큼만 늦어짐)")
    # ratings belong to blocks (task x delay); A_first and A_moving share task A's, so use A_moving and B
    rs = [(d, g[(c, d)]["rating"]) for c in ("A_moving", "B") for d in LEVELS
          if (c, d) in g and g[(c, d)]["rating"] is not None]
    if rs:
        s = slope(*zip(*rs))
        L.append("  주관 평점: 지연 단계가 하나뿐" if s is None else f"  주관 평점(1–5)의 지연에 따른 기울기: 100 ms당 {100 * s:+.2f}")
    else:
        L.append("  주관 평점: 기록 없음 (블록 끝에 제어 페이지에서 1–5 입력)")
    n_bad = sum(1 for _, ok in marks if ok is False)
    L.append("")
    L.append("요약: " + ("모든 판정 통과" if n_bad == 0 else f"확인할 항목 {n_bad}개 ([!!] 표시)"))
    return L, marks


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("path", help="a session folder, a participant folder (data/pilot, data/P3) or data/")
    ap.add_argument("-o", "--out", help="output folder (default analysis/tables/<pilot|P3|main|session>)")
    ap.add_argument("--with-pilot", action="store_true", help="with data/ : keep the pilot sessions")
    ap.add_argument("--no-delay-check", action="store_true", help="skip check_delay.py")
    a = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    res = collect(a.path, a.with_pilot)
    if not res["dirs"]:
        sys.exit(f"no session (trials.jsonl) under {a.path}")
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(__file__)), "tables", label_of(a.path))
    write_tables(res, out)
    delay_rows = None
    if not a.no_delay_check:
        import check_delay
        delay_rows = []
        for d in res["dirs"]:
            delay_rows += check_delay.session_checks(d)[0]
    print(f"세션 {len(res['dirs'])}개, 시행 {len(res['trials'])}개 → {out}")
    lines, _ = verdict(res, delay_rows)
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
