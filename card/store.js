// Stickers and emails, kept in the same Firebase Realtime Database as the visitor counter (rules in dev/database.rules.json).
//   signed/<no>  the stickers on the pole. Everyone can read them; they go up straight away.
//   keys/<no>    a secret made up by the signer's browser, so only that browser can change the sticker. Nobody can read these.
//   emails/<no>  emails people chose to leave. The site can add one per number, and can't read them.
//   closed       true stops new stickers. Take stickers down, or close the pole, with dev/review.py.
const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname); // dev/serve.py answers instead
const BASE = local ? '/store' : 'https://devank-card-default-rtdb.asia-southeast1.firebasedatabase.app/card';
const KEEP = 'card-signed';
const ask = (path, o) => fetch(BASE + path, { cache: 'no-store', signal: AbortSignal.timeout(25000), ...o });
const send = async (method, path, data) => { const r = await ask(path + '.json?print=silent', { method, body: JSON.stringify(data) }); if (!r.ok) throw Object.assign(Error(r.status), { refused: r.status === 401 || r.status === 403 }); };

// Pen strokes travel as text: "x,y,x,y;x,y,..." in a 1000 x 400 box.
export const packSig = s => s.map(l => l.join(',')).join(';');
export const openSig = t => String(t).slice(0, 14000).split(';').map(l => l.split(',').map(Number)).filter(l => l.length >= 2 && l.length % 2 === 0 && l.every(Number.isFinite));
const person = (no, p) => { const sig = openSig(p?.sig); return p && sig.length ? { no: +no, since: +p.since || 0, name: String(p.name).slice(0, 24), sig, look: String(p.look || '').slice(0, 20) } : null; };
const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } };

// everyone on the pole, first signed first
export async function signed() { const r = await ask('/signed.json'); if (!r.ok) throw Error(r.status); return Object.entries(await r.json() || {}).map(([no, p]) => person(no, p)).filter(Boolean).sort((a, b) => a.since - b.since || a.no - b.no); }
export function mySignature() { const p = kept(); return p && person(p.no, p); }
export const forget = () => { try { localStorage.removeItem(KEEP); } catch {} }; // their sticker was taken down
export const canChange = no => { const p = kept(); return !!p?.key && p.no === no; };
const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
export async function sign(no, name, sig, look, since) {
  const old = kept(), key = old?.key && old.no === no ? old.key : newKey(), at = Date.now();
  const p = { no, name, since: since || at, at, sig: packSig(sig), look };
  await send('PATCH', '', { [`signed/${no}`]: p, [`keys/${no}`]: { key, at } }); // both or neither
  try { localStorage.setItem(KEEP, JSON.stringify({ ...p, key })); } catch {}
  return person(no, p);
}
export const leaveEmail = (no, email) => send('PUT', `/emails/${no}`, { email, at: Date.now() });
