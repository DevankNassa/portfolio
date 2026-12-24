// Signatures and emails, kept in the same Firebase Realtime Database as the visitor counter (rules in dev/database.rules.json).
//   signed/<no>   on the pole, readable by everyone. Only dev/review.py puts things here.
//   waiting/<no>  new signatures. The site can add one per number, and can't read them.
//                 The same browser may replace its own, before or after it was approved.
//   keys/<no>     the secret each signer's browser made up, so only that browser can change the sticker later. Nobody can read these.
//   emails/<no>   emails people chose to leave. The site can add one per number, and can't read them.
const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname); // dev/serve.py answers instead
const BASE = local ? '/store' : 'https://devank-card-default-rtdb.asia-southeast1.firebasedatabase.app/card';
const KEEP = 'card-signed';
const ask = (path, o) => fetch(`${BASE}/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(25000), ...o });
const put = async (path, data) => { const r = await ask(path + '.json?print=silent', { method: 'PUT', body: JSON.stringify(data) }); if (!r.ok) throw Object.assign(Error(r.status), { refused: r.status === 401 || r.status === 403 }); };

// Pen strokes travel as text: "x,y,x,y;x,y,..." in a 1000 x 400 box.
export const packSig = s => s.map(l => l.join(',')).join(';');
export const openSig = t => String(t).slice(0, 14000).split(';').map(l => l.split(',').map(Number)).filter(l => l.length >= 2 && l.length % 2 === 0 && l.every(Number.isFinite));
const person = (no, p, extra) => { const sig = openSig(p?.sig); return p && sig.length ? { no: +no, spot: +p.spot || 0, name: String(p.name).slice(0, 24), date: /^\d{4}-\d\d-\d\d$/.test(p.date) ? p.date : '2026-12-24', sig, look: String(p.look || '').slice(0, 20), ...extra } : null; };

export async function signed() { const r = await ask('signed.json'); if (!r.ok) throw Error(r.status); return Object.entries(await r.json() || {}).map(([no, p]) => person(no, p)).filter(Boolean); }
const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } };
// what this browser signed last: shown on its own pole while it waits for approval
export function mySignature() { const p = kept(); return p && person(p.no, p, { waiting: true }); }
export const canChange = no => { const p = kept(); return !!p?.key && p.no === no; };
const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function sign(no, name, sig, look) {
  const old = kept(), same = old?.key && old.no === no;
  const p = { no, name, date: same ? old.date : new Date().toISOString().slice(0, 10), at: Date.now(), sig: packSig(sig), look, key: same ? old.key : newKey() };
  await put(`waiting/${no}`, p); try { localStorage.setItem(KEEP, JSON.stringify(p)); } catch {}
  return person(no, p, { waiting: true });
}
export const leaveEmail = (no, email) => put(`emails/${no}`, { email, at: Date.now() });
