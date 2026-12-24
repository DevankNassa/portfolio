#!/usr/bin/env python3
"""Preview server: the site plus a stand-in for the live database (visitor counter, signatures, emails).
Usage: serve.py PORT COUNT_FILE   (run from anywhere; signed.json, keys.json and emails.json go next to COUNT_FILE)"""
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
        body = self.rfile.read(size); spot = re.fullmatch(r'/(wall|store/emails)/([1-9]\d{0,8})\.json', path)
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
                if int(no) > self.count() or no in have: return denied()
                if name == 'emails' and no not in load('signed'): return denied()
                have[no] = data; save(name, have); return self.reply(data)
        self.send_error(400)

    def do_PATCH(self):  # a sticker and its key, saved together
        size = int(self.headers.get('Content-Length', 0))
        if size > 60000 or self.path.split('?')[0] != '/store.json': return self.send_error(400)
        try: data = json.loads(self.rfile.read(size)); [no] = [k[7:] for k in data if k.startswith('signed/')]; p, k = data[f'signed/{no}'], data[f'keys/{no}']
        except (ValueError, KeyError): return self.send_error(400)
        with lock:
            up, keys, old = load('signed'), load('keys'), load('keys').get(no)
            ok = no.isdigit() and 0 < int(no) <= self.count() and not load('closed') and p['at'] == k['at'] and (old['key'] == k['key'] if old else no not in up)
            if not ok: return self.reply({'error': 'Permission denied'}, 401)
            up[no], keys[no] = p, k; save('signed', up); save('keys', keys)
        self.reply(data)

http.server.ThreadingHTTPServer(('0.0.0.0', port), H).serve_forever()
