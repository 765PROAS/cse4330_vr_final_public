#!/usr/bin/env python3
"""Catch latency experiment server. Based on the CSE4330 HW4 serve.py
(via reuse/web/serve.py, legacy repo foveated_wse).

Serves the app/ folder and relays parameters between the control page on the
laptop (control.html) and the headset page (index.html).
Only the standard library is used.

Changes from HW4:
  * The headset page reloads when a web source changes (it holds the reload while
    a block runs, see js/main.js).
  * Start-up message shows the Quest (adb reverse) address.
  * M0: the foveation project's /config.json, /outputs/ and /api/pose are removed.
  * M4 (2026-12-03): the record API (docs/implementation_plan.md §3.6, §7):
      POST /api/session  {participant, meta}            -> data/<participant>/<session>/session.json
      POST /api/trial    {participant, session, records} -> .../trials.jsonl (one line per record)
      POST /api/frames   {participant, session, frames}  -> .../frames.jsonl (one line per frame)
      GET  /api/record   last session and line counts (control.html)

    python serve.py          # port 8080
    python serve.py 9000     # another port

Quest: WebXR needs https or localhost. Connect by USB, then on the computer
    adb reverse tcp:8080 tcp:8080
and open http://localhost:8080/ in the Quest browser.
"""
import json
import os
import re
import socket
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))          # app/
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

state = {"ver": 0, "params": {}}
viewer = {"t": 0.0}
# M3: latest headset status (any JSON) posted by the headset page once a second, shown on control.html
headset = {"t": 0.0, "status": None}
MAX_STATUS_BYTES = 64 * 1024

# M4: participant records, outside app/ (data/ is git-ignored). Only these names make a folder,
# so a request cannot write elsewhere.
DATA = os.path.join(os.path.dirname(ROOT), "data")
PARTICIPANT_RE = re.compile(r"^(P[1-9]|pilot)$")
SESSION_RE = re.compile(r"^\d{8}_\d{6}(_\d{1,2})?$")
MAX_RECORD_BYTES = 16 * 1024 * 1024
record = {"participant": None, "session": None, "trials": 0, "frames": 0, "t": 0.0}
lock = threading.Lock()


def source_rev():
    """Latest modification time of the page sources; the headset page reloads when it changes."""
    m = 0.0
    for d, _, files in os.walk(ROOT):
        for f in files:
            if f.endswith((".js", ".frag", ".vert", ".html")):
                try:
                    m = max(m, os.path.getmtime(os.path.join(d, f)))
                except OSError:
                    pass
    return m


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/" not in self.path:
            super().log_message(fmt, *args)

    def _json(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self, limit):
        n = int(self.headers.get("Content-Length", 0))
        if n > limit:
            raise ValueError("too large")
        return json.loads(self.rfile.read(n) or b"{}")

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/params":
            now = time.time()
            with lock:
                if "viewer=1" in u.query:
                    viewer["t"] = now
                out = {
                    "ver": state["ver"],
                    "params": dict(state["params"]),
                    "rev": source_rev(),
                    "viewerAge": (now - viewer["t"]) if viewer["t"] else None,
                }
            return self._json(out)
        if u.path == "/api/record":
            with lock:
                out = dict(record)
                out["age"] = (time.time() - record["t"]) if record["t"] else None
            return self._json(out)
        if u.path == "/api/status":
            with lock:
                age = (time.time() - headset["t"]) if headset["t"] else None
                out = {"age": age, "status": headset["status"]}
            return self._json(out)
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/params":
            return self._post_params()
        if path == "/api/status":
            return self._post_status()
        if path == "/api/session":
            return self._post_session()
        if path in ("/api/trial", "/api/frames"):
            return self._post_lines("trials" if path == "/api/trial" else "frames")
        return self._json({"error": "not found"}, 404)

    def _post_session(self):
        """M4: start a session. Makes data/<participant>/<YYYYmmdd_HHMMSS>/session.json."""
        try:
            body = self._read_json(1024 * 1024)
            part = body.get("participant")
            if not isinstance(part, str) or not PARTICIPANT_RE.match(part):
                raise ValueError("participant must be P1-P9 or pilot")
        except Exception as e:
            return self._json({"error": f"bad session: {e}"}, 400)
        with lock:
            base = time.strftime("%Y%m%d_%H%M%S")
            sid, k = base, 1
            while os.path.exists(os.path.join(DATA, part, sid)):
                k += 1
                sid = f"{base}_{k}"
            d = os.path.join(DATA, part, sid)
            os.makedirs(d)
            meta = dict(body.get("meta") or {}, session=sid, participant=part, serverTime=time.time())
            with open(os.path.join(d, "session.json"), "w", encoding="utf-8") as f:
                json.dump(meta, f, ensure_ascii=False, indent=1)
            record.update(participant=part, session=sid, trials=0, frames=0, t=time.time())
        return self._json({"session": sid, "dir": os.path.relpath(d, os.path.dirname(ROOT))})

    def _post_lines(self, kind):
        """M4: append records (trials) or frames, one JSON object per line."""
        try:
            body = self._read_json(MAX_RECORD_BYTES)
            part, sid = body.get("participant"), body.get("session")
            rows = body.get("records" if kind == "trials" else "frames")
            if not (isinstance(part, str) and PARTICIPANT_RE.match(part)):
                raise ValueError("participant")
            if not (isinstance(sid, str) and SESSION_RE.match(sid)):
                raise ValueError("session")
            if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
                raise ValueError("rows")
        except Exception as e:
            return self._json({"error": f"bad {kind}: {e}"}, 400)
        d = os.path.join(DATA, part, sid)
        if not os.path.isdir(d):
            return self._json({"error": "unknown session"}, 404)
        text = "".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n" for r in rows)
        with lock:
            with open(os.path.join(d, f"{kind}.jsonl"), "a", encoding="utf-8") as f:
                f.write(text)
            if record["session"] == sid:
                record[kind] += len(rows)
                record["t"] = time.time()
            n = record[kind] if record["session"] == sid else None
        return self._json({"ok": True, "added": len(rows), kind: n})

    def _post_status(self):
        """M3: the headset page reports its status (clock source, frame rate, controllers, ...)."""
        try:
            body = self._read_json(MAX_STATUS_BYTES)
            if not isinstance(body, dict):
                raise ValueError
        except Exception:
            return self._json({"error": "bad json"}, 400)
        with lock:
            headset["t"] = time.time()
            headset["status"] = body
        return self._json({"ok": True})

    def _post_params(self):
        try:
            body = self._read_json(1024 * 1024)
            if not isinstance(body, dict):
                raise ValueError
        except Exception:
            return self._json({"error": "bad json"}, 400)
        with lock:
            state["params"].update({k: v for k, v in body.items() if isinstance(v, (int, float))})
            state["ver"] += 1
            out = {"ver": state["ver"], "params": dict(state["params"])}
        return self._json(out)


def lan_ips():
    ips = set()
    try:  # address of the interface that routes outward; no packet is sent
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ips.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ips.add(info[4][0])
    except OSError:
        pass
    return sorted(ip for ip in ips if not ip.startswith("127."))


def main():
    try:
        httpd = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    except OSError as e:
        sys.exit(f"Cannot open port {PORT} ({e}). Try another port: python serve.py 9000")
    print(f"Serving {ROOT}")
    print(f"  laptop (control) : http://localhost:{PORT}/control.html")
    print(f"  laptop (viewer)  : http://localhost:{PORT}/index.html")
    print(f"  Quest (WebXR)    : adb reverse tcp:{PORT} tcp:{PORT}  then  http://localhost:{PORT}/")
    ips = lan_ips()
    if ips:
        print("  LAN (no WebXR, http only): " + "   or   ".join(f"http://{ip}:{PORT}/" for ip in ips))
    print("Ctrl+C to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")


if __name__ == "__main__":
    main()
