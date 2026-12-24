// Visitor numbers, kept in a Firebase Realtime Database (project devank-card). Its rules, in dev/database.rules.json,
// only allow adding one. Publish rule changes from dev/ with: firebase deploy --only database --project devank-card
const LIVE = 'https://devank-card-default-rtdb.asia-southeast1.firebasedatabase.app/card/visitors.json';
// On this PC and the home network, dev/serve.py answers instead, so testing never touches the real count.
const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
const URL_ = local ? '/count/visitors.json' : LIVE;
const KEY = 'card-no', wait = ms => new Promise(r => setTimeout(r, ms));
const ask = o => fetch(URL_, { cache: 'no-store', signal: AbortSignal.timeout(25000), ...o });

// Takes the next number. The write only goes through if nobody else took it since we looked, so no two visitors share one.
async function claim() {
  for (let i = 0; i < 20; i++) {
    const r = await ask({ headers: { 'X-Firebase-ETag': 'true' } }); if (!r.ok) throw Error(r.status);
    const no = (await r.json() || 0) + 1, w = await ask({ method: 'PUT', headers: { 'if-match': r.headers.get('ETag') }, body: String(no) });
    if (w.ok) return no;
    if (w.status !== 412) throw Error(w.status); // 412: someone was faster, look again
    await wait(Math.random() * 60 * (i + 1));
  }
  throw Error('too busy');
}

// Counts each browser once and remembers its number. Resolves to { total, isNew, no }, or null if there is no answer.
// Browsers counted before numbers were kept (they only have card-counted) take a number the next time they come.
export async function countVisit() {
  let no = null; try { no = parseInt(localStorage.getItem(KEY)) || null; } catch {}
  try {
    if (no) { const r = await ask(); if (!r.ok) throw Error(r.status); return { total: Math.max(await r.json() || 0, no), isNew: false, no }; }
    no = await claim(); try { localStorage.setItem(KEY, no); } catch {}
    return { total: no, isNew: true, no };
  } catch (e) { console.warn('visitor count unavailable', e.message); return null; }
}
