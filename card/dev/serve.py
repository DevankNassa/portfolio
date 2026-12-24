#!/usr/bin/env python3
"""Preview server: the site plus a stand-in for the live database (visitor counter, signatures, emails).
Usage: serve.py PORT COUNT_FILE   (run from anywhere; signed.json, waiting.json and emails.json go next to COUNT_FILE)"""
import http.server, json, pathlib, re, sys, threading
port, store = int(sys.argv[1]), pathlib.Path(sys.argv[2])
site = pathlib.Path(__file__).resolve().parents[2]
lock = threading.Lock()
store.parent.mkdir(parents=True, exist_ok=True)

def load(name):
    f = store.parent / f'{name}.json'
    return json.loads(f.read_text()) if f.exists() else {}
def save(name, data): (store.parent / f'{name}.json').write_text(json.dumps(data))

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
    def do_GET(self):
        path = self.path.split('?')[0]
        with lock:
            if path == '/count/visitors.json': n = self.count(); return self.reply(n, etag=str(n))
            if path == '/store/signed.json': return self.reply(load('signed'))
            if path == '/wall.json': return self.reply(load('wall'))  # the mock-ups in mockups/monument
        if path.startswith('/store/'): return self.reply({'error': 'Permission denied'}, 401)
        super().do_GET()
    def do_PUT(self):
        size = int(self.headers.get('Content-Length', 0)); path = self.path.split('?')[0]
        if size > 60000: return self.send_error(413)
        body = self.rfile.read(size); spot = re.fullmatch(r'/(wall|store/waiting|store/emails)/([1-9]\d{0,8})\.json', path)
        try: data = json.loads(body)
        except ValueError: return self.send_error(400)
        denied = lambda: self.reply({'error': 'Permission denied'}, 401)
        with lock:
            if path == '/count/visitors.json':  # same behaviour as Firebase: if-match, and the rule "one more than now"
                n = self.count()
                if self.headers.get('if-match', str(n)) != str(n): return self.reply(n, 412, str(n))
                if data != n + 1: return denied()
                store.write_text(str(data)); return self.reply(data)
            if spot and isinstance(data, dict):  # the main checks of database.rules.json
                name, no = spot[1].split('/')[-1], spot[2]; have = load(name)
                if int(no) > self.count() or (no in have and name != 'waiting'): return denied()
                if name == 'waiting':
                    key = have[no].get('key') if no in have else load('keys').get(no)
                    if key != data.get('key') if key else no in load('signed'): return denied()
                if name == 'emails' and no not in load('waiting') and no not in load('signed'): return denied()
                have[no] = data; save(name, have); return self.reply(data)
        self.send_error(400)

http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()
