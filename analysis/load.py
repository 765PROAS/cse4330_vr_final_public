"""Read one recorded session (implementation plan §7, M4 record path of app/serve.py).

A session folder data/<P1-9|pilot>/<YYYYmmdd_HHMMSS>/ holds
    session.json   meta (params at the start, frame rate, time source)
    trials.jsonl   one line per stick (task A) or throw (task B), plus block_start / block_end lines
    frames.jsonl   one line per frame while a block ran: t, blk, raw {v, p, q, g}, shown {v, p, g, tq}, dt

All times are ms on the headset frame clock, the same clock as the stimulus times in the trial
records (tDrop, tCall) and the grip times (tGrabRaw, tGrabDelayed).
"""
import json
import os

import numpy as np


def read_jsonl(path):
    """List of dicts, one per non-empty line. A missing file gives []."""
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def block_frames(frames, block):
    """Frames of one block as arrays: t (n,) ms; raw (n, 3) m, NaN where the hand was not tracked;
    shown (n, 3) m, NaN where not shown; tq (n,) ms (delay line read time)."""
    fs = [f for f in frames if f.get("blk") == block]
    fs.sort(key=lambda f: f["t"])
    n = len(fs)
    t = np.array([f["t"] for f in fs], dtype=float)
    raw = np.full((n, 3), np.nan)
    shown = np.full((n, 3), np.nan)
    tq = np.full(n, np.nan)
    for i, f in enumerate(fs):
        r, s = f.get("raw") or {}, f.get("shown") or {}
        if r.get("v") and r.get("p") is not None:
            raw[i] = r["p"]
        if s.get("v") and s.get("p") is not None:
            shown[i] = s["p"]
        if s.get("tq") is not None:
            tq[i] = s["tq"]
    return {"t": t, "raw": raw, "shown": shown, "tq": tq}


_CACHE = {}   # path -> (file stamps, session): onset.py, check_delay.py and metrics.py read a session once


def _stamp(path):
    return tuple(os.path.getmtime(os.path.join(path, f)) if os.path.exists(os.path.join(path, f)) else None
                 for f in ("session.json", "trials.jsonl", "frames.jsonl"))


def load_session(path):
    """{dir, meta, trials (records only), blocks (block_start/end lines), frames (by block number)}.
    Kept in memory for the next call on the same folder until one of its files changes."""
    key, st = os.path.abspath(path), _stamp(path)
    if key in _CACHE and _CACHE[key][0] == st:
        return _CACHE[key][1]
    s = _load_session(path)
    _CACHE[key] = (st, s)
    return s


def _load_session(path):
    meta_path = os.path.join(path, "session.json")
    meta = {}
    if os.path.exists(meta_path):
        with open(meta_path, encoding="utf-8") as f:
            meta = json.load(f)
    lines = read_jsonl(os.path.join(path, "trials.jsonl"))
    trials = [r for r in lines if not r.get("type")]
    blocks = [r for r in lines if r.get("type")]
    frames = read_jsonl(os.path.join(path, "frames.jsonl"))
    nums = sorted({f.get("blk") for f in frames if f.get("blk") is not None})
    return {"dir": path, "meta": meta, "trials": trials, "blocks": blocks,
            "frames": {b: block_frames(frames, b) for b in nums}}


def session_dirs(path):
    """Session folders under path: path itself if it holds trials.jsonl, otherwise every folder below
    it that does (a participant folder or the whole data/ folder)."""
    if os.path.exists(os.path.join(path, "trials.jsonl")):
        return [path]
    out = []
    for d, _, files in os.walk(path):
        if "trials.jsonl" in files:
            out.append(d)
    return sorted(out)
