#!/usr/bin/env python3
"""Preview server: the site plus a stand-in for the live visitor counter.
Usage: serve.py PORT COUNT_FILE   (run from anywhere)"""
import http.server, json, pathlib, sys, threading
port, store = int(sys.argv[1]), pathlib.Path(sys.argv[2])
site = pathlib.Path(__file__).resolve().parents[2]
lock = threading.Lock()

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a): super().__init__(*a, directory=str(site))
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def count(self, add):
        with lock:
            n = int(store.read_text()) if store.exists() else 0
            if add:
                n += 1; store.parent.mkdir(parents=True, exist_ok=True); store.write_text(str(n))
        body = json.dumps(n).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        if self.path == '/count/visitors.json': self.count(False)
        else: super().do_GET()
    def do_PUT(self):
        body = self.rfile.read(min(int(self.headers.get('Content-Length', 0)), 200))
        if self.path == '/count/visitors.json' and body == b'{".sv":{"increment":1}}': self.count(True)
        else: self.send_error(400)

http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()
