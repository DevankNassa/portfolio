#!/usr/bin/env python3
"""Approve new signatures and read the emails people left. Opens only on this PC: http://localhost:1761
Usage: review.py live            the real database, through the Firebase CLI (you must be logged in to it)
       review.py FOLDER          the preview server's files, for trying it out"""
import glob, http.server, json, os, pathlib, subprocess, sys, tempfile, threading
where = sys.argv[1] if len(sys.argv) == 2 else sys.exit(__doc__)
PORT, PROJECT, lock = 1761, 'devank-card', threading.Lock()

# mise only offers the CLI on the Node version it was installed with, so look for it there first
CLI = next(iter(sorted(glob.glob(os.path.expanduser('~/.local/share/mise/installs/node/*/bin/firebase')), reverse=True)), 'firebase')
ENV = {**os.environ, 'PATH': os.path.dirname(CLI) + ':' + os.environ['PATH']}

def firebase(*args):
    r = subprocess.run([CLI, *args, '--project', PROJECT], capture_output=True, text=True, timeout=90, env=ENV)
    if r.returncode: raise RuntimeError((r.stderr or r.stdout).strip()[-400:])
    return r.stdout
def read(name):
    if where == 'live': return json.loads(firebase('database:get', f'/card/{name}') or 'null') or {}
    f = pathlib.Path(where) / f'{name}.json'; return json.loads(f.read_text()) if f.exists() else {}
def write(changes):  # {'signed/13': {...}, 'waiting/13': None}, all or nothing
    if where == 'live':
        with tempfile.NamedTemporaryFile('w', suffix='.json') as f:
            json.dump(changes, f); f.flush(); firebase('database:update', '/card', f.name, '--force')
        return
    for path, value in changes.items():
        name, no = path.split('/'); data = read(name); data.pop(no, None)
        if value is not None: data[no] = value
        (pathlib.Path(where) / f'{name}.json').write_text(json.dumps(data))

PAGE = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Signatures to review</title>
<style>body{font:16px/1.5 system-ui;max-width:900px;margin:40px auto;padding:0 20px;background:#f6f1e8;color:#210604}h1{font-size:30px}h2{margin-top:44px}
#list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}article{background:#fff;border-radius:10px;padding:14px}canvas{width:100%;display:block}
button{font:600 16px system-ui;min-height:44px;padding:0 16px;border:0;border-radius:6px;cursor:pointer;background:#e6dccd;color:inherit}.yes{background:#210604;color:#fff}.row{display:flex;gap:8px;margin-top:10px}td{padding:6px 18px 6px 0}</style>
<h1>Signatures to review <small>(WHERE)</small></h1><p id="msg" role="status">Loading</p><div id="list"></div><h2>On the pole</h2><div id="on"></div><h2>Emails</h2><table id="mail"></table><p><button id="copy" hidden>Copy all emails</button></p>
<script>
const $=i=>document.getElementById(i),el=(t,s)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;return e};
const post=(what,no)=>fetch('/'+what,{method:'POST',headers:{'X-Review':'1'},body:no}).then(async r=>{if(!r.ok)throw Error(await r.text())});
async function load(){try{const r=await fetch('/data');if(!r.ok)throw Error(await r.text());const d=await r.json(),w=Object.entries(d.waiting),s=Object.entries(d.signed),m=Object.entries(d.emails);
 $('msg').textContent=w.length?w.length+' waiting':'Nothing waiting.';$('list').replaceChildren(...w.map(([no,p])=>card(no,p,no in d.signed)));
 $('on').replaceChildren(...(s.length?s.map(([no,p])=>{const b=el('button','Take down No. '+no+', '+p.name);b.style.margin='0 8px 8px 0';b.onclick=()=>act('remove',no,b);return b}):[el('p','Nobody yet.')]));
 $('mail').replaceChildren(...(m.length?m.map(([no,e])=>{const t=el('tr');t.append(el('td','No. '+no),el('td',e.email));return t}):[el('tr','No emails yet.')]));
 $('copy').hidden=!m.length;$('copy').onclick=()=>navigator.clipboard.writeText(m.map(x=>x[1].email).join(', ')).then(()=>$('copy').textContent='Copied');
}catch(e){$('msg').textContent='Could not load: '+e.message}}
async function act(what,no,b){b.disabled=true;$('msg').textContent='Saving';try{await post(what,no);await load()}catch(e){$('msg').textContent='That did not work: '+e.message;b.disabled=false}}
function card(no,p,change){const a=el('article'),c=el('canvas');c.width=1000;c.height=400;const x=c.getContext('2d');x.lineWidth=13;x.lineCap=x.lineJoin='round';
 for(const l of String(p.sig).split(';')){const n=l.split(',').map(Number);x.beginPath();x.moveTo(n[0],n[1]);for(let i=0;i<n.length;i+=2)x.lineTo(n[i],n[i+1]+.1);x.stroke()}
 const r=el('div');r.className='row';const y=el('button','Approve'),z=el('button','Reject');y.className='yes';y.onclick=()=>act('approve',no,y);z.onclick=()=>act('reject',no,z);r.append(y,z);
 a.append(c,el('strong','No. '+no+', '+p.name),el('div',p.date+', '+String(p.look).split(',')[0]+(change?'. Changing the one on the pole':'')),r);return a}
load()</script></html>'''

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def out(self, code, body, kind='text/plain'):
        body = body.encode(); self.send_response(code); self.send_header('Content-Type', kind + '; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.send_header('Cache-Control', 'no-store'); self.end_headers(); self.wfile.write(body)
    def mine(self): return self.headers.get('Host') in (f'localhost:{PORT}', f'127.0.0.1:{PORT}')
    def do_GET(self):
        if not self.mine(): return self.out(403, 'no')
        if self.path == '/': return self.out(200, PAGE.replace('WHERE', 'live site' if where == 'live' else 'preview'), 'text/html')
        if self.path != '/data': return self.out(404, 'not found')
        try:
            with lock: self.out(200, json.dumps({n: read(n) for n in ('waiting', 'signed', 'emails')}), 'application/json')
        except Exception as e: self.out(500, str(e))
    def do_POST(self):
        no = self.rfile.read(min(int(self.headers.get('Content-Length', 0)), 20)).decode()
        if not self.mine() or self.headers.get('X-Review') != '1' or not no.isdigit(): return self.out(403, 'no')  # other websites can't press these buttons
        try:
            with lock:
                if self.path == '/approve':
                    p, up = read('waiting')[no], read('signed')
                    spot = up[no]['spot'] if no in up else 1 + max((int(q.get('spot', 0)) for q in up.values()), default=0)  # next free place, kept when a sticker is changed
                    write({f'signed/{no}': {k: p[k] for k in ('name', 'date', 'sig', 'look')} | {'spot': spot}, f'keys/{no}': p['key'], f'waiting/{no}': None})
                elif self.path == '/reject': write({f'waiting/{no}': None} | ({} if no in read('signed') else {f'emails/{no}': None}))
                elif self.path == '/remove': write({f'signed/{no}': None})
                else: return self.out(404, 'not found')
            self.out(200, 'ok')
        except Exception as e: self.out(500, str(e))

print(f'Review page: http://localhost:{PORT}'); http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
