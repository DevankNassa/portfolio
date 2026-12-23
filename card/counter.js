// Visitor count, kept in a Firebase Realtime Database (project devank-card). Its rules, in dev/database.rules.json,
// only allow adding one. Publish rule changes from dev/ with: firebase deploy --only database --project devank-card
const LIVE = 'https://devank-card-default-rtdb.asia-southeast1.firebasedatabase.app/card/visitors.json';
// On this PC and the home network, dev/serve.py answers instead, so testing never touches the real count.
const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
const URL_ = local ? '/count/visitors.json' : LIVE;

// Counts each browser once. Resolves to { total, isNew }, or null if there is no answer.
export async function countVisit() {
  let seen = false; try { seen = !!localStorage.getItem('card-counted'); } catch {}
  try {
    const ask = o => fetch(URL_, { cache: 'no-store', signal: AbortSignal.timeout(25000), ...o }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
    if (!seen) { await ask({ method: 'PUT', body: '{".sv":{"increment":1}}' }); try { localStorage.setItem('card-counted', '1'); } catch {} }
    const total = await ask();
    return Number.isInteger(total) ? { total, isNew: !seen } : null;
  } catch (e) { console.warn('visitor count unavailable', e.message); return null; }
}
