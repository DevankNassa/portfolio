/* The rug on the home page.
   The page is laid out as normal HTML. This script reads where the title, the medallions and
   the date sit, designs a rug around them, and knots it row by row as the visitor scrolls.
   Every visit gets a new rug number, which seeds the ground colour, the dye drift (abrash)
   and the small motifs. The border motifs are the ones from the notes' design language. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const rug = $('#rug'), tilesEl = $('#tiles'), loom = $('#loom'), shuttle = $('#shuttle'), field = $('#field');
  const countText = $('#count-text'), tieRest = $('#tie-rest');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // ---------- colours ----------
  const HEX = { k: '#1e1c1b', w: '#f2efee', r: '#bf332b', b: '#24507c', y: '#e0ab38', c: '#b99876', d: '#755038', g: '#bfbcb6', a: '#514f4b', n: '#2b2421' };
  const KEYS = Object.keys(HEX);
  const PAL = KEYS.map((k) => [1, 3, 5].map((i) => parseInt(HEX[k].slice(i, i + 2), 16)));
  const I = {}; KEYS.forEach((k, i) => (I[k] = i + 1)); // 0 means "nothing painted here"

  const RECIPES = [
    { name: 'indigo', field: 'b', band: 'r', scatter: ['c', 'y', 'w'] },
    { name: 'madder', field: 'r', band: 'b', scatter: ['w', 'y', 'c'] },
    { name: 'night', field: 'n', band: 'r', scatter: ['c', 'r', 'y'] },
  ];

  // ---------- drawings (one character per knot) ----------
  const M = (s) => s.trim().split('\n').map((r) => r.trim());
  const MOTIFS = [ // 9x9, from the design language: pole, plug, cassette, bird, bulb, key, cup, eye, driver
    M(`.#.#.#.#.\n.#######.\n....#....\n..#.#.#..\n..#####..\n....#....\n....###..\n....###..\n....#....`),
    M(`..#...#..\n..#...#..\n.#######.\n.#######.\n.#######.\n..#####..\n...###...\n....#....\n....#....`),
    M(`.........\n#########\n#.......#\n#.##.##.#\n#.##.##.#\n#.......#\n#########\n#.#####.#\n.........`),
    M(`.........\n...##....\n..#.##...\n.######..\n...######\n....####.\n....#.#..\n#########\n.........`),
    M(`..#####..\n.#.....#.\n#..#.#..#\n#..###..#\n.#..#..#.\n..#.#.#..\n..#####..\n...###...\n..#####..`),
    M(`...###...\n..#...#..\n..#...#..\n...###...\n....#....\n....#....\n....###..\n....#....\n....##...`),
    M(`..#.#.#..\n.#.#.#...\n.........\n#######..\n#######.#\n#######.#\n#######..\n.#####...\n..###....`),
    M(`.........\n..#####..\n.#.....#.\n#..###..#\n#..#.#..#\n#..###..#\n.#.....#.\n..#####..\n.........`),
    M(`..#####..\n..#.#.#..\n..#.#.#..\n..#####..\n...###...\n....#....\n....#....\n....#....\n...###...`),
  ];
  const STAR = M(`#...#...#\n.#..#..#.\n..#.#.#..\n...###...\n####.####\n...###...\n..#.#.#..\n.#..#..#.\n#...#...#`);

  const ICONS = {
    faders: M(`
      ..k....k....k...
      ..k....k....k...
      .rrr...k....k...
      .rrr...k....k...
      ..k....k....k...
      ..k....k...bbb..
      ..k....k...bbb..
      ..k...yyy...k...
      ..k...yyy...k...
      ..k....k....k...
      ..k....k....k...
      ..k....k....k...
      ................
      kkkkkkkkkkkkkkk.`),
    bed: M(`
      kk..............
      kk..............
      kkwww...........
      kkaaa...........
      kkrrrrrrrrrrrrrr
      kkrrrrrrrrrrrrrr
      kkrrrrrrrrrrrrrr
      kkyyyyyyyyyyyyyy
      kkddddddddddddkk
      kk............kk
      kk............kk`),
    chest: M(`
      ..kkkkkkkkkkkk..
      .kddddddddddddk.
      kddddddddddddddk
      kkkkkkkkkkkkkkkk
      kdddddkyykdddddk
      kdddddkyykdddddk
      kddddddkkddddddk
      kddddddddddddddk
      kddddddddddddddk
      kkkkkkkkkkkkkkkk`),
    flask: M(`
      .....kkkkkk.....
      ......k..k......
      ......k..k......
      ......k..k......
      .....k....k.....
      ....k......k....
      ...k..y.....k...
      ..kbbbbbbbybbk..
      .kbbbybbbbbbbbk.
      .kbbbbbbbbbybbk.
      kbbbbbbbbbbbbbbk
      kkkkkkkkkkkkkkkk`),
    ball: M(`
      .....kkkkkk.....
      ...kkrrrrrrkk...
      ..krrrrrrrrrrk..
      .krrrwwwwwwrrrk.
      .krrwwkkkkwwrrk.
      krrrwwwwwkwwrrrk
      krrrwwwwkwwwrrrk
      krrrwwwkwwwwrrrk
      krrrwwwkwwwwrrrk
      .krrwwwkwwwwrrk.
      .krrrwwwwwwrrrk.
      ..krrrrrrrrrrk..
      ...kkrrrrrrkk...
      .....kkkkkk.....`),
    bulb: M(`
      .....kkkkkk.....
      ....kyyyyyyk....
      ...kyyyyyyyyk...
      ..kyyywyyyyyyk..
      ..kyywyyyyyyyk..
      ..kyyyyyyyyyyk..
      ..kyyykyykyyyk..
      ...kyyykkyyyk...
      ....kyykkyyk....
      .....kyyyyk.....
      ......kggk......
      .....kkkkkk.....
      ......kggk......
      .....kkkkkk.....
      .......kk.......`),
  };

  const BIG = { // 5x7
    D: M(`####.\n#...#\n#...#\n#...#\n#...#\n#...#\n####.`),
    E: M(`#####\n#....\n#....\n####.\n#....\n#....\n#####`),
    V: M(`#...#\n#...#\n#...#\n#...#\n#...#\n.#.#.\n..#..`),
    A: M(`.###.\n#...#\n#...#\n#####\n#...#\n#...#\n#...#`),
    N: M(`#...#\n##..#\n##..#\n#.#.#\n#..##\n#..##\n#...#`),
    K: M(`#...#\n#..#.\n#.#..\n##...\n#.#..\n#..#.\n#...#`),
    S: M(`.####\n#....\n#....\n.###.\n....#\n....#\n####.`),
  };
  const MINI = { // 3x5
    0: M(`###\n#.#\n#.#\n#.#\n###`), 1: M(`.#.\n##.\n.#.\n.#.\n###`), 2: M(`###\n..#\n###\n#..\n###`),
    3: M(`###\n..#\n###\n..#\n###`), 4: M(`#.#\n#.#\n###\n..#\n..#`), 5: M(`###\n#..\n###\n..#\n###`),
    6: M(`###\n#..\n###\n#.#\n###`), 7: M(`###\n..#\n..#\n..#\n..#`), 8: M(`###\n#.#\n###\n#.#\n###`),
    9: M(`###\n#.#\n###\n..#\n###`), '.': M(`.\n.\n.\n.\n#`),
  };

  // ---------- randomness ----------
  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function mulberry(a) {
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- state ----------
  const T = 64; // rows per canvas tile
  let seed, recipe;
  let k = 6, kp = 12, cols = 0, rows = 0, BAND = 13, W = 3, B = 20, mobile = false;
  let overlay = new Uint8Array(0), abrash = new Float32Array(0), keepClear = [];
  let tiles = [], patterns = [], sprite = null;
  let tied = 0, total = 0, done = false, rush = false;
  let labels = [];
  let phase = 0, lastCount = '';
  const fmt = (n) => n.toLocaleString('en-IN');

  function newSeed() {
    seed = 1000000 + Math.floor(Math.random() * 9000000);
    recipe = RECIPES[seed % RECIPES.length];
    const today = new Date();
    document.querySelectorAll('[data-rug-no]').forEach((e) => (e.textContent = fmt(seed)));
    document.querySelectorAll('[data-ground]').forEach((e) => (e.textContent = recipe.name));
    document.querySelectorAll('[data-today]').forEach((e) => (e.textContent = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })));
    document.querySelectorAll('.label').forEach((e) => e.style.setProperty('--tilt', ((Math.random() - 0.5) * 1.6).toFixed(2) + 'deg'));
  }

  // ---------- painting fixed things into the overlay ----------
  function put(c, r, idx) { if (c >= 0 && r >= 0 && c < cols && r < rows) overlay[r * cols + c] = idx; }

  function textWidth(str, font) { let w = 0; for (const ch of str) w += (ch === ' ' ? 3 : font[ch][0].length) + 1; return w - 1; }
  function paintText(lines, font, s, box, fg, sh) {
    const gh = font[Object.keys(font)[0]].length;
    const height = lines.length * gh * s + (lines.length - 1) * 3 * s;
    let y = box.r0 + Math.floor((box.r1 - box.r0 - height) / 2);
    const pts = [];
    for (const line of lines) {
      let x = box.c0 + Math.floor((box.c1 - box.c0 - textWidth(line, font) * s) / 2);
      for (const ch of line) {
        if (ch === ' ') { x += 4 * s; continue; }
        const g = font[ch];
        g.forEach((row, gy) => [...row].forEach((v, gx) => {
          if (v !== '#') return;
          for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) pts.push(x + gx * s + b, y + gy * s + a);
        }));
        x += (g[0].length + 1) * s;
      }
      y += gh * s + 3 * s;
    }
    for (let i = 0; i < pts.length; i += 2) put(pts[i] + 1, pts[i + 1] + 1, I[sh]);
    for (let i = 0; i < pts.length; i += 2) put(pts[i], pts[i + 1], I[fg]);
  }

  function paintMedallion(box, motif) {
    const Z = Math.min(box.c1 - box.c0, box.r1 - box.r0);
    const cx = box.c0 + Math.floor((box.c1 - box.c0) / 2), cy = box.r0 + Math.floor((box.r1 - box.r0) / 2);
    const R = Math.floor(Z / 2) - 4;
    // an octagonal gul: rings counted inward from the edge
    const dist = (ax, ay) => Math.max(ax, ay, Math.round((ax + ay) * 0.7));
    const INNER = 5; // knots of border before the paper centre
    let n = 0;
    for (let dy = -R - 3; dy <= R + 3; dy++) for (let dx = -R - 3; dx <= R + 3; dx++) {
      const ax = Math.abs(dx), ay = Math.abs(dy), d = dist(ax, ay);
      let col = 0;
      if (d <= R) {
        const ring = R - d;
        if (ring === 0 || ring === 2 || ring === INNER) col = I.k;
        else if (ring === 1) col = I.y;
        else if (ring > 2 && ring < INNER) col = ring === 3 && (((dx + dy) % 3) + 3) % 3 === 0 ? I.w : I.r;
        else col = I.w;
      } else if ((dx === 0 && ay <= R + 3) || (dy === 0 && ax <= R + 3) || (ay === R + 3 && ax <= 1) || (ax === R + 3 && ay <= 1)) {
        col = I.k; // the four little stems at the tips
      }
      if (col) { put(cx + dx, cy + dy, col); n++; }
    }
    const icon = ICONS[motif];
    if (icon) {
      const h = icon.length, w = Math.max(...icon.map((r) => r.length));
      // the largest whole-knot scale at which every drawn knot stays on the paper centre
      const fits = (s) => icon.every((row, y) => [...row].every((ch, x) => ch === '.' || [0, s - 1].every((a) => [0, s - 1].every((b) => {
        const px = Math.floor(-(w * s) / 2) + x * s + b, py = Math.floor(-(h * s) / 2) + y * s + a;
        return dist(Math.abs(px), Math.abs(py)) < R - INNER;
      }))));
      let s = 1;
      while (s < 4 && fits(s + 1)) s++;
      const ox = cx - Math.floor((w * s) / 2), oy = cy - Math.floor((h * s) / 2);
      icon.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) put(ox + x * s + b, oy + y * s + a, I[ch]);
      }));
    }
    keepClear.push([cx - R - 6, cy - R - 6, cx + R + 6, cy + R + 6]);
    return n;
  }

  // ---------- the rug's own pattern ----------
  function bandIdx(c, r, X, Y) {
    const hi = 2 + BAND, off = (BAND - 9) >> 1;
    if (X < hi && Y < hi) { // corner block with a star
      const mu = X - 2 - off, mv = Y - 2 - off;
      return mu >= 0 && mu < 9 && mv >= 0 && mv < 9 && STAR[mv][mu] === '#' ? I.y : I.k;
    }
    const horiz = Y < hi;
    const along = horiz ? c - hi : r - hi;
    const L = horiz ? cols - 2 * hi : rows - 2 * hi;
    const across = horiz ? (r < rows / 2 ? r - 2 : r - (rows - hi)) : (c < cols / 2 ? c - 2 : c - (cols - hi));
    const side = horiz ? (r < rows / 2 ? 0 : 5) : (c < cols / 2 ? 7 : 3);
    const m = Math.max(1, Math.floor(L / 14)), p = L / m;
    const i = Math.min(m - 1, Math.max(0, Math.floor(along / p)));
    const start = Math.round(i * p + p / 2) - 4;
    const a = along - start, b = across - off;
    const mu = horiz ? a : b, mv = horiz ? b : a;
    const which = (i + side + seed) % 9;
    if (mu >= 0 && mu < 9 && mv >= 0 && mv < 9 && MOTIFS[which][mv][mu] === '#') return I[['w', 'y', 'w', 'g'][(i + side) % 4]];
    const bi = Math.round(along / p);
    if (bi > 0 && bi < m) {
      const du = along - Math.round(bi * p), dv = across - (BAND >> 1);
      if (Math.abs(du) + Math.abs(dv) <= 1) return I.k;
    }
    return I[recipe.band];
  }

  function fieldIdx(c, r) {
    const F = I[recipe.field];
    const g = mobile ? 10 : 12, half = g >> 1;
    const fr = r - B, cy = Math.floor(fr / g);
    const fc = c - B + (cy & 1 ? half : 0), cx = Math.floor(fc / g);
    const u = fc - cx * g - half, v = fr - cy * g - half;
    if (Math.abs(u) > 2 || Math.abs(v) > 2) return F;
    const h = hash(cx, cy, seed);
    if (h < 0.35) return F;
    let col = 0;
    if (h < 0.75) { if (Math.abs(u) + Math.abs(v) <= 1) col = recipe.scatter[0]; }
    else if (h < 0.92) { if ((u === 0 && Math.abs(v) <= 2) || (v === 0 && Math.abs(u) <= 2)) col = recipe.scatter[1]; }
    else if (Math.abs(u) + Math.abs(v) === 2) col = recipe.scatter[2]; else if (!u && !v) col = recipe.scatter[1];
    if (!col) return F;
    for (const z of keepClear) if (c >= z[0] && c <= z[2] && r >= z[1] && r <= z[3]) return F;
    return I[col];
  }

  function colorIdx(c, r) {
    const o = overlay[r * cols + c];
    if (o) return o;
    const X = Math.min(c, cols - 1 - c), Y = Math.min(r, rows - 1 - r), d = Math.min(X, Y);
    if (d === 0) return I.k;
    if (d === 1) return I.w;
    if (d < 2 + BAND) return bandIdx(c, r, X, Y);
    if (d === 2 + BAND) return I.w;
    if (d === 3 + BAND) return I.k;
    if (d < B) { // running wave between border and field
      if (W === 1) return I.y;
      const w = d - (4 + BAND), t = Y <= X ? c : r;
      return w === [0, 1, 2, 1][t % 4] ? I.y : I.k;
    }
    return fieldIdx(c, r);
  }

  function rgbAt(c, r) {
    const p = PAL[colorIdx(c, r) - 1];
    const f = abrash[r] * (1 + (hash(c, r, seed ^ 0x5f3) - 0.5) * 0.08);
    return `rgb(${Math.min(255, p[0] * f) | 0},${Math.min(255, p[1] * f) | 0},${Math.min(255, p[2] * f) | 0})`;
  }

  // ---------- drawing knots ----------
  function makeSprite(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.11)';
    g.beginPath(); g.ellipse(n * 0.3, n * 0.46, n * 0.27, n * 0.44, -0.38, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.10)';
    g.beginPath(); g.ellipse(n * 0.7, n * 0.46, n * 0.27, n * 0.44, 0.38, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.20)'; g.lineWidth = Math.max(1, n * 0.08);
    g.beginPath(); g.moveTo(n * 0.5, n * 0.12); g.lineTo(n * 0.5, n * 0.94); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, Math.round(n * 0.86), n, n - Math.round(n * 0.86));
    return cv;
  }

  function knot(i) {
    const r = (i / cols) | 0;
    let c = i - r * cols;
    if (r & 1) c = cols - 1 - c; // the weaver works back and forth
    const g = tiles[(r / T) | 0], x = c * kp, y = (r % T) * kp;
    g.fillStyle = rgbAt(c, r); g.fillRect(x, y, kp, kp);
    g.drawImage(sprite, x, y);
  }
  function tieRange(a, b) { for (let i = a; i < b; i++) knot(i); }

  function redrawAll() {
    for (let r = 0; r * cols < tied; r++) {
      const end = Math.min(tied, (r + 1) * cols);
      if (end < (r + 1) * cols) { tieRange(r * cols, end); break; }
      const t = (r / T) | 0, g = tiles[t], y = (r % T) * kp;
      for (let c = 0; c < cols; c++) { g.fillStyle = rgbAt(c, r); g.fillRect(c * kp, y, kp, kp); }
      g.fillStyle = patterns[t]; g.fillRect(0, y, cols * kp, kp);
    }
  }

  function buildTiles() {
    tilesEl.textContent = ''; tiles = []; patterns = [];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    kp = Math.max(1, Math.round(k * dpr));
    sprite = makeSprite(kp);
    for (let t = 0; t * T < rows; t++) {
      const h = Math.min(T, rows - t * T);
      const cv = document.createElement('canvas');
      cv.width = cols * kp; cv.height = h * kp;
      cv.style.top = t * T * k + 'px'; cv.style.width = cols * k + 'px'; cv.style.height = h * k + 'px';
      tilesEl.appendChild(cv);
      const g = cv.getContext('2d');
      tiles.push(g); patterns.push(g.createPattern(sprite, 'repeat'));
    }
  }

  // ---------- layout ----------
  function layout() {
    const frontPx = cols ? (tied / cols) * k : 0;
    const vw = document.documentElement.clientWidth;
    mobile = vw < 720;
    k = mobile ? 4 : 6;
    cols = Math.floor(Math.min(1120, vw - 2 * (mobile ? 12 : 40)) / k);
    BAND = mobile ? 11 : 13; W = mobile ? 1 : 3; B = 4 + BAND + W;
    rug.style.setProperty('--k', k + 'px');
    rug.style.setProperty('--edge', B * k + 'px');
    rug.style.width = cols * k + 'px';

    // the woven name needs whole knots of height
    const F = cols - 2 * B, ts = Math.max(1, Math.min(4, Math.floor((F - 9) / textWidth('DEVANK', BIG))));
    $('#weave-title').style.height = (2 * 7 * ts + 3 * ts + 6) * k + 'px';
    const ds = mobile ? 1 : 2;
    $('#weave-date').style.height = (5 * ds + 4) * k + 'px';

    rug.style.height = 'auto';
    rows = Math.ceil(field.offsetHeight / k);
    rug.style.height = rows * k + 'px';
    total = rows * cols;

    // abrash: the dye drifts slowly from row to row
    const rnd = mulberry(seed);
    const raw = Array.from({ length: rows + 30 }, () => rnd() * 2 - 1);
    abrash = new Float32Array(rows);
    for (let r = 0; r < rows; r++) { let s = 0; for (let j = 0; j < 30; j++) s += raw[r + j]; abrash[r] = 1 + 0.55 * (s / 30); }

    overlay = new Uint8Array(cols * rows); keepClear = [];
    const rr = rug.getBoundingClientRect();
    document.querySelectorAll('[data-weave]').forEach((el) => {
      const b = el.getBoundingClientRect();
      const box = { c0: Math.round((b.left - rr.left) / k), r0: Math.round((b.top - rr.top) / k), c1: Math.round((b.right - rr.left) / k), r1: Math.round((b.bottom - rr.top) / k) };
      const type = el.dataset.weave;
      if (type === 'title') { paintText(['DEVANK', 'NASSA'], BIG, ts, box, 'w', 'k'); keepClear.push([box.c0, box.r0, box.c1, box.r1]); }
      else if (type === 'date') {
        const d = new Date(), p2 = (x) => String(x).padStart(2, '0');
        paintText([`${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`], MINI, ds, box, 'y', 'k');
        keepClear.push([box.c0, box.r0, box.c1, box.r1]);
      } else if (type === 'medallion') {
        const n = paintMedallion(box, el.dataset.motif);
        const cap = el.closest('figure') && el.closest('figure').querySelector('[data-knots]');
        if (cap) cap.textContent = fmt(n);
      }
    });
    document.querySelectorAll('[data-total]').forEach((e) => (e.textContent = fmt(total)));

    labels = [...field.querySelectorAll('.label')].map((el) => {
      const b = el.getBoundingClientRect();
      return { el, y: b.top - rr.top + Math.min(b.height * 0.35, 90) };
    });

    buildTiles();
    tied = reduce ? total : Math.min(total, Math.floor(frontPx / k) * cols);
    redrawAll();
    place();
  }

  // ---------- the loop ----------
  function place() {
    const y = (tied / cols) * k;
    loom.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    for (const l of labels) if (l.y < y && !l.el.classList.contains('sewn')) l.el.classList.add('sewn');
    const txt = `Rug Nº ${fmt(seed)} · ${fmt(tied)} of ${fmt(total)} knots tied`;
    if (txt !== lastCount) { countText.textContent = txt; lastCount = txt; }
    if (tied >= total && !done) { done = true; rug.classList.add('done'); tieRest.hidden = true; }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (tied < total) {
      const top = rug.getBoundingClientRect().top;
      const wantRows = rush ? rows : Math.max(0, Math.min(rows, Math.ceil((innerHeight - 70 - top) / k)));
      const want = wantRows * cols;
      if (tied < want) {
        const dist = (want - tied) / cols;
        const v = rush ? 2400 : Math.max(55, Math.min(520, dist * 1.3)); // rows per second
        const n = Math.min(want - tied, Math.max(1, Math.round(v * dt * cols)));
        tieRange(tied, tied + n); tied += n;
        phase += dt * 7;
        shuttle.style.transform = `translate3d(${((0.5 - 0.5 * Math.cos(phase)) * (cols * k - 62)).toFixed(1)}px,0,0)`;
        place();
      }
    }
    requestAnimationFrame(frame);
  }

  // ---------- controls ----------
  tieRest.addEventListener('click', () => { rush = true; });
  $('#reknot').addEventListener('click', () => {
    newSeed(); tied = 0; done = false; rush = false; tieRest.hidden = false;
    rug.classList.remove('done');
    labels.forEach((l) => l.el.classList.remove('sewn'));
    window.scrollTo(0, 0);
    layout();
  });

  let lastW = document.documentElement.clientWidth, timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = document.documentElement.clientWidth;
      if (w !== lastW) { lastW = w; layout(); }
    }, 180);
  });

  newSeed();
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  if (reduce) { tieRest.hidden = true; place(); } else requestAnimationFrame(frame);
})();
