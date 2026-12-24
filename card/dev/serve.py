#!/usr/bin/env python3
"""Preview server: the site plus stand-ins for the live visitor counter and the signature wall mock-ups.
Usage: serve.py PORT COUNT_FILE   (run from anywhere; signatures go in wall.json next to COUNT_FILE)"""
import http.server, json, pathlib, re, sys, threading
port, store = int(sys.argv[1]), pathlib.Path(sys.argv[2])
site = pathlib.Path(__file__).resolve().parents[2]
wall = store.parent / 'wall.json'
lock = threading.Lock()
store.parent.mkdir(parents=True, exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a): super().__init__(*a, directory=str(site))
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def reply(self, data, code=200, etag=None):
        body = json.dumps(data).encode()
        self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(body)))
        if etag is not None: self.send_header('ETag', etag)
        self.end_headers(); self.wfile.write(body)
    def count(self): return int(store.read_text()) if store.exists() else 0
    def signed(self): return json.loads(wall.read_text()) if wall.exists() else {}
    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/count/visitors.json':
            with lock: n = self.count()
            self.reply(n, etag=str(n))
        elif path == '/wall.json':
            with lock: w = self.signed()
            self.reply(w)
        else: super().do_GET()
    def do_PUT(self):
        size = int(self.headers.get('Content-Length', 0))
        if size > 60000: return self.send_error(413)
        body = self.rfile.read(size); spot = re.fullmatch(r'/wall/(\d{1,9})\.json', self.path)
        try: data = json.loads(body)
        except ValueError: return self.send_error(400)
        with lock:
            if self.path == '/count/visitors.json':  # same behaviour as Firebase: if-match, and the rule "one more than now"
                n = self.count()
                if self.headers.get('if-match', str(n)) != str(n): return self.reply(n, 412, str(n))
                if data != n + 1: return self.reply({'error': 'Permission denied'}, 401)
                store.write_text(str(data)); return self.reply(data)
            if spot and isinstance(data, dict):
                w = self.signed()
                if spot[1] in w or not 0 < int(spot[1]) <= self.count(): return self.reply({'error': 'Permission denied'}, 401)
                w[spot[1]] = data; wall.write_text(json.dumps(w)); return self.reply(data)
        self.send_error(400)

http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()
