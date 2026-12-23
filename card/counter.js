// Visitor count. Speaks the Firebase Realtime Database REST protocol, so going live means putting
// the database address here, for example 'https://<project>.firebaseio.com/card/visitors.json'.
// The database rule should only allow adding one: ".write": "newData.val() === (data.exists() ? data.val() : 0) + 1"
const LIVE = '';
// On this PC and the home network, dev/serve.py answers instead.
const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
const URL_ = LIVE || (local ? '/count/visitors.json' : '');

// Counts each browser once. Resolves to { total, isNew }, or null if there is no answer.
export async function countVisit() {
  if (!URL_) return null;
  let seen = false; try { seen = !!localStorage.getItem('card-counted'); } catch {}
  try {
    const ask = o => fetch(URL_, { cache: 'no-store', signal: AbortSignal.timeout(8000), ...o }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
    if (!seen) { await ask({ method: 'PUT', body: '{".sv":{"increment":1}}' }); try { localStorage.setItem('card-counted', '1'); } catch {} }
    const total = await ask();
    return Number.isInteger(total) ? { total, isNew: !seen } : null;
  } catch (e) { console.warn('visitor count unavailable', e.message); return null; }
}
