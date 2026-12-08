/* The rug on the home page.
   The page is laid out as normal HTML. This script reads where the panels, pictures, medallions
   and the name sit, designs a Turkish-style rug around them, and knots it row by row just ahead
   of the reader. Text and pictures appear as the rows under them are knotted. The rug is the
   same for every visitor. Only canvas tiles near the screen are kept in memory. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const rug = $('#rug'), tilesEl = $('#tiles'), loom = $('#loom'), shuttle = $('#shuttle'), field = $('#field');
  const countText = $('#count-text'), tieRest = $('#tie-rest');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');
  window.__loomOK = true; // the script arrived; from here on, fail() handles errors

  // if anything here breaks, show the page as plain text on the bare warp instead of nothing
  let failed = false;
  function fail(e) {
    if (failed) return;
    failed = true;
    console.error('loom:', e);
    document.documentElement.classList.remove('js');
    rug.classList.add('failed');
    document.querySelectorAll('.panel').forEach((el) => (el.style.clipPath = ''));
  }
  const safe = (fn) => (...args) => { if (failed) return; try { return fn(...args); } catch (e) { fail(e); } };

  // ---------- wool ----------
  const HEX = {
    k: '#1c1d26', // indigo-black, for outlines
    w: '#efe4cf', // undyed ivory
    r: '#b3302a', // madder red
    R: '#82211d', // dark madder
    b: '#24426f', // indigo
    B: '#6f97bf', // sky blue
    y: '#d9a13a', // saffron
    g: '#4e7a55', // green
    c: '#b48a5a', // camel
    d: '#6d4630', // walnut
    a: '#5a5450', // grey-brown
    p: '#f7f0e3', // bleached ivory
  };
  const KEYS = Object.keys(HEX);
  const PAL = KEYS.map((k) => [1, 3, 5].map((i) => parseInt(HEX[k].slice(i, i + 2), 16)));
  const I = {}; KEYS.forEach((k, i) => (I[k] = i + 1)); // 0 means "nothing painted here"
  function nearest(r, g, b) {
    let best = 1, bd = Infinity;
    for (let i = 0; i < PAL.length; i++) {
      const p = PAL[i], d = 2 * (r - p[0]) ** 2 + 4 * (g - p[1]) ** 2 + 3 * (b - p[2]) ** 2;
      if (d < bd) { bd = d; best = i + 1; }
    }
    return best;
  }

  // ---------- drawings, one character per knot ----------
  const M = (s) => s.trim().split('\n').map((r) => r.trim());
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
      kkppp...........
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
      .krrrppppppprrk.
      .krrppkkkkpprrk.
      krrrpppppkpprrrk
      krrrppppkppprrrk
      krrrpppkpppprrrk
      krrrpppkpppprrrk
      .krrpppkpppprrk.
      .krrrpppppprrrk.
      ..krrrrrrrrrrk..
      ...kkrrrrrrkk...
      .....kkkkkk.....`),
    bulb: M(`
      .....kkkkkk.....
      ....kyyyyyyk....
      ...kyyyyyyyyk...
      ..kyyypyyyyyyk..
      ..kyypyyyyyyyk..
      ..kyyyyyyyyyyk..
      ..kyyykyykyyyk..
      ...kyyykkyyyk...
      ....kyykkyyk....
      .....kyyyyk.....
      ......kcck......
      .....kkkkkk.....
      ......kcck......
      .....kkkkkk.....
      .......kk.......`),
  };
  const MINI = { // 3x5 digits
    0: M(`###\n#.#\n#.#\n#.#\n###`), 1: M(`.#.\n##.\n.#.\n.#.\n###`), 2: M(`###\n..#\n###\n#..\n###`),
    3: M(`###\n..#\n###\n..#\n###`), 4: M(`#.#\n#.#\n###\n..#\n..#`), 5: M(`###\n#..\n###\n..#\n###`),
    6: M(`###\n#..\n###\n#.#\n###`), 7: M(`###\n..#\n..#\n..#\n..#`), 8: M(`###\n#.#\n###\n#.#\n###`),
    9: M(`###\n#.#\n###\n..#\n###`),
  };

  // ---------- two sizes of rug ----------
  const CONF = {
    desk: {
      k: 5, gutter: 40, over: 22, M: 17, star: [4, 6], hook: 6, step: 20, lattice: 22, fmot: 4, notch: 3, gulR: 27,
      frame: ['k', 'y', 'r', 'k'],
      bands: [['line', 2, 'k'], ['saw', 5], ['line', 1, 'w'], ['main', 17], ['line', 1, 'w'], ['barber', 5], ['line', 1, 'k']],
    },
    mob: {
      k: 3, gutter: 0, over: 0, M: 11, star: [3, 4], hook: 4, step: 14, lattice: 16, fmot: 3, notch: 2, gulR: 17,
      frame: ['k', 'y', 'k'],
      bands: [['line', 1, 'k'], ['saw', 2], ['line', 1, 'w'], ['main', 11], ['line', 1, 'w'], ['line', 1, 'k']],
    },
  };

  // ---------- randomness with a fixed seed, so the rug is always the same ----------
  const SEED = 2026;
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
  let cf = CONF.desk, k = 5, kp = 10, cols = 0, rows = 0, B = 0, mainS = 0, depth = [];
  let overlay = new Uint8Array(0), abrash = new Float32Array(0), keepClear = [];
  let tiles = [], sprite = null;
  let tied = 0, total = 0, done = false, rush = false, gen = 0;
  let panels = [], pics = [];
  let phase = 0, lastCount = '';
  const fmt = (n) => n.toLocaleString('en-IN');

  function put(c, r, idx) { if (c >= 0 && r >= 0 && c < cols && r < rows) overlay[r * cols + c] = idx; }

  // ---------- motifs ----------
  function star(dx, dy, a, b) {
    const inS = (x, y) => (Math.abs(x) <= a && Math.abs(y) <= a) || Math.abs(x) + Math.abs(y) <= b;
    if (!inS(dx, dy)) return 0;
    if (!inS(dx + 1, dy) || !inS(dx - 1, dy) || !inS(dx, dy + 1) || !inS(dx, dy - 1)) return I.k;
    const d = Math.abs(dx) + Math.abs(dy);
    if (d === 0) return I.y;
    if (d <= b - 4) return I.r;
    return I.w;
  }
  function hookDiamond(dx, dy, b) {
    const ax = Math.abs(dx), ay = Math.abs(dy), d = ax + ay;
    if (d <= b) {
      if (d === b) return I.y;
      if (d === b - 1) return I.k;
      if (d === 0) return I.y;
      if (d <= 2) return I.w;
      return I.r;
    }
    if (d === b + 1 && ax > 0 && ay > 0 && ax % 2 === 0) return I.y; // latch hooks
    return 0;
  }

  // ---------- the border ----------
  function mainIdx(c, r, X, Y) {
    const M = cf.M, mc = (M - 1) >> 1, e = mainS + M;
    if (X < e && Y < e) return star(X - mainS - mc, Y - mainS - mc, cf.star[0], cf.star[1]) || I.b;
    let along, L, across;
    if (Y < e) { along = c - e; L = cols - 2 * e; across = Y - mainS - mc; }
    else { along = r - e; L = rows - 2 * e; across = X - mainS - mc; }
    let m = Math.max(1, Math.round(L / cf.step));
    if (m % 2 === 0) m -= 1;
    const p = L / m;
    const i = Math.min(m - 1, Math.max(0, Math.floor(along / p)));
    const da = along - Math.floor((i + 0.5) * p);
    const v = i % 2 === 0 ? hookDiamond(da, across, cf.hook) : star(da, across, cf.star[0], cf.star[1]);
    if (v) return v;
    if (across === 0) return I.y; // the vine
    if (Math.abs(across) === 1 && (((along % 4) + 4) % 4) === (across > 0 ? 0 : 2)) return I.g; // its leaves
    return I.b;
  }

  function borderIdx(c, r, X, Y, d) {
    const [type, u, w, col] = depth[d];
    const t = Y <= X ? c : r;
    if (type === 'line') return I[col];
    if (type === 'saw') return I[u < Math.abs((t % (2 * w)) - w) ? 'r' : 'w'];
    if (type === 'barber') return I[['r', 'w', 'b', 'y'][Math.floor(((t + u) % 12) / 3)]];
    return mainIdx(c, r, X, Y);
  }

  // ---------- the field: madder with a lattice of small eyes and stars ----------
  function fieldIdx(c, r) {
    const g = cf.lattice, half = g >> 1, R = cf.fmot, F = cols - 2 * B;
    const fr = r - B, cy = Math.floor(fr / g);
    const shift = ((F - 1) >> 1) % half + (cy & 1 ? half : 0); // a motif sits on the centre line
    const fc = c - B - shift + half, cx = Math.floor(fc / g);
    const u = fc - cx * g - half, v = fr - cy * g - half;
    const ax = Math.abs(u), ay = Math.abs(v);
    if (ax > R || ay > R) return I.r;
    const mc = c - u, mr = r - v; // this motif's centre
    if (mc - R < B + 1 || mc + R > cols - 2 - B || mr - R < B + 1 || mr + R > rows - 2 - B) return I.r;
    for (const z of keepClear) if (mc + R >= z[0] && mc - R <= z[2] && mr + R >= z[1] && mr - R <= z[3]) return I.r;
    let col = 0;
    if ((cx + cy) & 1) {
      const d = ax + ay;
      if (d <= R) col = d === R ? I.b : d === R - 1 ? I.w : d === 0 ? I.y : I.b;
    } else {
      const a = R - 2, b = R - 1;
      const inS = (x, y) => (Math.abs(x) <= a && Math.abs(y) <= a) || Math.abs(x) + Math.abs(y) <= b;
      if (inS(u, v)) col = !inS(u + 1, v) || !inS(u - 1, v) || !inS(u, v + 1) || !inS(u, v - 1) ? I.R : I.y;
    }
    return col || I.r;
  }

  function colorIdx(c, r) {
    const o = overlay[r * cols + c];
    if (o) return o;
    const X = Math.min(c, cols - 1 - c), Y = Math.min(r, rows - 1 - r), d = Math.min(X, Y);
    return d < B ? borderIdx(c, r, X, Y, d) : fieldIdx(c, r);
  }

  function rgbAt(c, r) {
    const p = PAL[colorIdx(c, r) - 1];
    const f = abrash[r] * (1 + (hash(c, r, SEED) - 0.5) * 0.07);
    return `rgb(${Math.min(255, p[0] * f) | 0},${Math.min(255, p[1] * f) | 0},${Math.min(255, p[2] * f) | 0})`;
  }

  // ---------- things placed by the page ----------
  function paintPanel(b) {
    const n = cf.notch, fr = cf.frame;
    for (let y = b.r0; y < b.r1; y++) for (let x = b.c0; x < b.c1; x++) {
      const ex = Math.min(x - b.c0, b.c1 - 1 - x), ey = Math.min(y - b.r0, b.r1 - 1 - y);
      const e = Math.min(ex, ey, ex + ey - n);
      if (e < 0) continue;
      put(x, y, e < fr.length ? I[fr[e]] : I.w);
    }
    keepClear.push([b.c0 - 2, b.r0 - 2, b.c1 + 1, b.r1 + 1]);
  }

  const gulDist = (ax, ay) => Math.max(ax, ay, Math.round((ax + ay) * 0.7));
  function gulPlan(motif) {
    const R = cf.gulR, INNER = 5, icon = ICONS[motif];
    let n = 0, s = 1;
    for (let dy = -R - 3; dy <= R + 3; dy++) for (let dx = -R - 3; dx <= R + 3; dx++) if (gulKnot(dx, dy, R, INNER)) n++;
    if (icon) {
      const h = icon.length, w = Math.max(...icon.map((row) => row.length));
      // the largest whole-knot scale at which every drawn knot stays on the ivory centre
      const fits = (z) => icon.every((row, y) => [...row].every((ch, x) => ch === '.' || [0, z - 1].every((a) => [0, z - 1].every((c) => {
        const px = Math.floor(-(w * z) / 2) + x * z + c, py = Math.floor(-(h * z) / 2) + y * z + a;
        return gulDist(Math.abs(px), Math.abs(py)) < R - INNER;
      }))));
      while (s < 3 && fits(s + 1)) s++;
    }
    return { R, INNER, icon, s, n };
  }
  function gulKnot(dx, dy, R, INNER) {
    const ax = Math.abs(dx), ay = Math.abs(dy), d = gulDist(ax, ay), t = Math.floor(R / 1.4);
    if (d <= R) {
      const ring = R - d;
      if (ring === 0 || ring === 2 || ring === INNER) return I.k;
      if (ring === 1) return I.y;
      if (ring < INNER) return ring === 3 && (((dx + dy) % 3) + 3) % 3 === 0 ? I.w : I.b;
      return I.w;
    }
    if ((dx === 0 && ay <= R + 3) || (dy === 0 && ax <= R + 3) || (ay === R + 3 && ax <= 1) || (ax === R + 3 && ay <= 1)) return I.k; // stems
    if (ax === ay && ax > t && ax <= t + 3) return I.y; // ram's horns at the corners
    return 0;
  }
  function paintGul(b) {
    const cx = b.c0 + Math.floor((b.c1 - b.c0) / 2), cy = b.r0 + Math.floor((b.r1 - b.r0) / 2);
    const { R, INNER, icon, s } = gulPlan(b.el.dataset.motif);
    for (let dy = -R - 3; dy <= R + 3; dy++) for (let dx = -R - 3; dx <= R + 3; dx++) {
      const col = gulKnot(dx, dy, R, INNER);
      if (col) put(cx + dx, cy + dy, col);
    }
    if (icon) {
      const h = icon.length, w = Math.max(...icon.map((row) => row.length));
      const ox = cx + Math.floor(-(w * s) / 2), oy = cy + Math.floor(-(h * s) / 2);
      icon.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) put(ox + x * s + c, oy + y * s + a, I[ch]);
      }));
    }
    keepClear.push([cx - R - 5, cy - R - 5, cx + R + 5, cy + R + 5]);
  }

  // the name, in the page's own serif, knotted
  let namePlan = null;
  function planName(widthKnots) {
    const g = document.createElement('canvas').getContext('2d');
    const font = (px) => `${px}px "Rozha One", Georgia, serif`;
    g.font = font(100);
    const one = g.measureText('Devank Nassa').width / 100;
    const two = Math.max(g.measureText('Devank').width, g.measureText('Nassa').width) / 100;
    let lines = ['Devank Nassa'], em = Math.floor((widthKnots * 0.9) / one);
    if (em < 26) { lines = ['Devank', 'Nassa']; em = Math.floor((widthKnots * 0.86) / two); }
    em = Math.min(em, 60);
    g.font = font(em);
    const ms = lines.map((l) => g.measureText(l));
    const asc = Math.max(...ms.map((m) => m.actualBoundingBoxAscent)), desc = Math.max(...ms.map((m) => m.actualBoundingBoxDescent));
    const lineH = Math.ceil(asc + desc), gap = Math.round(em * 0.1);
    const height = lines.length * lineH + (lines.length - 1) * gap + 6;
    namePlan = { lines, em, asc, lineH, gap, height };
    return height;
  }
  function paintName(b) {
    const W = b.c1 - b.c0, H = b.r1 - b.r0, P = namePlan;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.font = `${P.em}px "Rozha One", Georgia, serif`; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = '#000';
    g.lineWidth = Math.max(0.6, P.em * 0.03); g.lineJoin = 'round';
    const top = Math.floor((H - (P.height - 6)) / 2);
    P.lines.forEach((l, i) => { const y = top + P.asc + i * (P.lineH + P.gap); g.fillText(l, W / 2, y); g.strokeText(l, W / 2, y); });
    const a = g.getImageData(0, 0, W, H).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 90;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (on(x, y)) put(b.c0 + x, b.r0 + y, I.b);
      else if (on(x - 1, y - 1) || (P.em > 26 && on(x - 2, y - 2))) put(b.c0 + x, b.r0 + y, I.y); // gilded shadow
    }
  }

  function paintYear(b, text) {
    const s = cf === CONF.desk ? 2 : 2;
    const w = text.length * 4 * s - s, h = 5 * s;
    const x0 = b.c0 + Math.floor((b.c1 - b.c0 - w) / 2), y0 = b.r0 + Math.floor((b.r1 - b.r0 - h) / 2);
    const pts = [];
    [...text].forEach((ch, i) => MINI[ch].forEach((row, gy) => [...row].forEach((v, gx) => {
      if (v === '#') for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) pts.push(x0 + i * 4 * s + gx * s + c, y0 + gy * s + a);
    })));
    for (let i = 0; i < pts.length; i += 2) put(pts[i] + 1, pts[i + 1] + 1, I.y);
    for (let i = 0; i < pts.length; i += 2) put(pts[i], pts[i + 1], I.r);
  }

  function paintPic(b, rr) {
    const el = b.el, img = el.querySelector('img');
    if (el.classList.contains('framed')) {
      for (let y = b.r0 - 2; y < b.r1 + 2; y++) for (let x = b.c0 - 2; x < b.c1 + 2; x++) {
        const ring = Math.max(b.c0 - x, x - (b.c1 - 1), b.r0 - y, y - (b.r1 - 1));
        if (ring === 1) put(x, y, I.k); else if (ring === 2) put(x, y, I.y);
      }
    }
    // put the sharp picture exactly over its knots
    const er = el.getBoundingClientRect();
    img.style.left = b.c0 * k - (er.left - rr.left) + 'px';
    img.style.top = b.r0 * k - (er.top - rr.top) + 'px';
    img.style.width = (b.c1 - b.c0) * k + 'px';
    img.style.height = (b.r1 - b.r0) * k + 'px';
    const pic = { el, img, b, bottom: b.r1 * k, dev: el.classList.contains('developed') };
    pics.push(pic);
    const myGen = gen;
    const sample = () => {
      if (myGen !== gen) return;
      const W = b.c1 - b.c0, H = b.r1 - b.r0;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, W, H);
      let d;
      try { d = g.getImageData(0, 0, W, H).data; } catch (e) { return; }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (d[i + 3] > 110) put(b.c0 + x, b.r0 + y, nearest(d[i], d[i + 1], d[i + 2]));
      }
      redrawBox(b.c0, b.r0, b.c1, b.r1);
    };
    img.loading = 'eager';
    if (img.complete && img.naturalWidth) sample(); else img.addEventListener('load', sample, { once: true });
  }

  // ---------- drawing knots ----------
  function makeSprite(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.12)';
    g.beginPath(); g.ellipse(n * 0.3, n * 0.46, n * 0.27, n * 0.44, -0.38, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.11)';
    g.beginPath(); g.ellipse(n * 0.7, n * 0.46, n * 0.27, n * 0.44, 0.38, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = Math.max(1, n * 0.08);
    g.beginPath(); g.moveTo(n * 0.5, n * 0.12); g.lineTo(n * 0.5, n * 0.94); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, Math.round(n * 0.86), n, n - Math.round(n * 0.86));
    return cv;
  }

  const orderIndex = (c, r) => r * cols + (r & 1 ? cols - 1 - c : c); // the weaver works back and forth
  function drawKnot(t, c, r) {
    const x = c * kp, y = (r - t.r0) * kp;
    t.g.fillStyle = rgbAt(c, r); t.g.fillRect(x, y, kp, kp);
    t.g.drawImage(sprite, x, y);
  }
  function tieRange(a, b) {
    for (let i = a; i < b; i++) {
      const r = (i / cols) | 0, t = tiles[(r / T) | 0];
      if (!t.live) continue;
      let c = i - r * cols;
      if (r & 1) c = cols - 1 - c;
      drawKnot(t, c, r);
    }
  }
  function redrawBox(c0, r0, c1, r1) {
    for (let r = Math.max(0, r0); r < Math.min(rows, r1); r++) {
      const t = tiles[(r / T) | 0];
      if (!t || !t.live) continue;
      for (let c = Math.max(0, c0); c < Math.min(cols, c1); c++) if (orderIndex(c, r) < tied) drawKnot(t, c, r);
    }
  }
  function paintTile(t) {
    for (let r = t.r0; r < t.r0 + t.h && r * cols < tied; r++) {
      const end = Math.min(tied, (r + 1) * cols);
      if (end < (r + 1) * cols) { tieRange(r * cols, end); break; }
      const y = (r - t.r0) * kp;
      for (let c = 0; c < cols; c++) { t.g.fillStyle = rgbAt(c, r); t.g.fillRect(c * kp, y, kp, kp); }
      t.g.fillStyle = t.pat; t.g.fillRect(0, y, cols * kp, kp);
    }
  }
  function goLive(t) {
    t.cv.width = cols * kp; t.cv.height = t.h * kp;
    t.g = t.cv.getContext('2d'); t.pat = t.g.createPattern(sprite, 'repeat');
    t.live = true; paintTile(t);
  }
  function goDark(t) { t.cv.width = t.cv.height = 0; t.live = false; t.g = null; }
  function updateLive() {
    const top = -rug.getBoundingClientRect().top;
    const a = Math.floor((top - innerHeight) / k / T), b = Math.floor((top + 2 * innerHeight) / k / T);
    tiles.forEach((t, i) => {
      if (i >= a && i <= b) { if (!t.live) goLive(t); }
      else if (t.live) goDark(t);
    });
  }
  function buildTiles() {
    tilesEl.textContent = ''; tiles = [];
    kp = Math.max(1, Math.round(k * Math.min(2, window.devicePixelRatio || 1)));
    sprite = makeSprite(kp);
    for (let t = 0; t * T < rows; t++) {
      const h = Math.min(T, rows - t * T), cv = document.createElement('canvas');
      cv.width = cv.height = 0;
      cv.style.top = t * T * k + 'px'; cv.style.width = cols * k + 'px'; cv.style.height = h * k + 'px';
      tilesEl.appendChild(cv);
      tiles.push({ cv, g: null, pat: null, r0: t * T, h, live: false });
    }
  }

  // ---------- layout ----------
  const layout = safe(layoutInner);
  function layoutInner() {
    gen++;
    const frontPx = cols ? (tied / cols) * k : 0;
    const vw = document.documentElement.clientWidth;
    cf = vw < 720 ? CONF.mob : CONF.desk;
    k = cf.k;
    cols = Math.floor(Math.min(1120, vw - 2 * cf.gutter) / k);
    depth = []; B = 0;
    for (const [type, w, col] of cf.bands) {
      if (type === 'main') mainS = B;
      for (let u = 0; u < w; u++) depth.push([type, u, w, col]);
      B += w;
    }
    const s = rug.style;
    s.setProperty('--k', k + 'px'); s.setProperty('--edge', B * k + 'px'); s.setProperty('--frame', cf.frame.length * k + 'px');
    s.setProperty('--over', cf.over + 'px'); s.setProperty('--gul', (2 * cf.gulR + 9) * k + 'px');
    s.width = cols * k + 'px';

    document.querySelectorAll('.gul').forEach((el) => {
      const next = el.nextElementSibling, cap = next && next.querySelector('[data-knots]');
      if (cap) cap.textContent = fmt(gulPlan(el.dataset.motif).n);
    });
    const nameEl = $('#name');
    nameEl.style.height = planName(Math.floor(nameEl.clientWidth / k)) * k + 'px';
    $('#year').style.height = 14 * k + 'px';

    s.height = 'auto';
    rows = Math.ceil(field.offsetHeight / k);
    s.height = rows * k + 'px';
    total = rows * cols;

    const rnd = mulberry(SEED);
    const raw = Array.from({ length: rows + 30 }, () => rnd() * 2 - 1);
    abrash = new Float32Array(rows);
    for (let r = 0; r < rows; r++) { let a = 0; for (let j = 0; j < 30; j++) a += raw[r + j]; abrash[r] = 1 + 0.4 * (a / 30); }

    overlay = new Uint8Array(cols * rows); keepClear = []; pics = [];
    const rr = rug.getBoundingClientRect();
    const boxes = [...document.querySelectorAll('[data-weave]')].map((el) => {
      const b = el.getBoundingClientRect();
      return { el, type: el.dataset.weave, c0: Math.round((b.left - rr.left) / k), r0: Math.round((b.top - rr.top) / k), c1: Math.round((b.right - rr.left) / k), r1: Math.round((b.bottom - rr.top) / k) };
    });
    const ORDER = ['panel', 'gul', 'name', 'year', 'pic'];
    boxes.sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    for (const b of boxes) {
      if (b.type === 'panel') paintPanel(b);
      else if (b.type === 'gul') paintGul(b);
      else if (b.type === 'name') paintName(b);
      else if (b.type === 'year') paintYear(b, '2026');
      else if (b.type === 'pic') paintPic(b, rr);
    }
    document.querySelectorAll('[data-total]').forEach((e) => (e.textContent = fmt(total)));
    if (Math.ceil(field.offsetHeight / k) !== rows && !layoutInner.again) { layoutInner.again = true; layoutInner(); layoutInner.again = false; return; }

    panels = [...field.querySelectorAll('.panel')].map((el) => {
      const b = el.getBoundingClientRect();
      return { el, top: b.top - rr.top, h: b.height, vis: -1 };
    });

    buildTiles();
    tied = reduce ? total : Math.min(total, Math.floor(frontPx / k) * cols);
    updateLive();
    place();
  }

  // ---------- each frame ----------
  function place() {
    const y = (tied / cols) * k;
    loom.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    for (const p of panels) {
      const vis = Math.max(0, Math.min(p.h, y - p.top));
      if (vis !== p.vis) { p.vis = vis; p.el.style.clipPath = vis >= p.h ? 'none' : `inset(0 0 ${(p.h - vis).toFixed(1)}px 0)`; }
    }
    for (const p of pics) if (!p.dev && y >= p.bottom) {
      p.dev = true;
      const el = p.el;
      if (reduce) el.classList.add('developed'); else setTimeout(() => el.classList.add('developed'), 300);
    }
    const txt = `${fmt(tied)} of ${fmt(total)} knots tied`;
    if (txt !== lastCount) { countText.textContent = txt; lastCount = txt; }
    if (tied >= total && !done) { done = true; rug.classList.add('done'); tieRest.hidden = true; }
  }

  let last = performance.now();
  function frame(now) {
    if (failed) return;
    try { step(now); } catch (e) { fail(e); return; }
    requestAnimationFrame(frame);
  }
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    updateLive();
    if (tied < total) {
      const top = rug.getBoundingClientRect().top;
      const wantRows = rush ? rows : Math.max(0, Math.min(rows, Math.ceil((innerHeight - 70 - top) / k)));
      const want = wantRows * cols;
      if (tied < want) {
        const distPx = ((want - tied) / cols) * k;
        const v = rush ? 12000 : Math.max(260, Math.min(9000, distPx * 1.6)); // px per second
        const n = Math.min(want - tied, Math.max(1, Math.round((v * dt / k) * cols)));
        tieRange(tied, tied + n); tied += n;
        phase += dt * 7;
        shuttle.style.transform = `translate3d(${((0.5 - 0.5 * Math.cos(phase)) * (cols * k - 62)).toFixed(1)}px,0,0)`;
        place();
      }
    }
  }

  // ---------- controls ----------
  tieRest.addEventListener('click', () => { rush = true; });
  $('#reknot').addEventListener('click', () => {
    tied = 0; done = false; rush = false; tieRest.hidden = false;
    rug.classList.remove('done');
    document.querySelectorAll('.pic.developed').forEach((e) => e.classList.remove('developed'));
    window.scrollTo(0, 0);
    layout();
  });

  addEventListener('scroll', safe(() => { if (tiles.length) updateLive(); }), { passive: true });

  let lastW = document.documentElement.clientWidth, timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = document.documentElement.clientWidth;
      if (w !== lastW) { lastW = w; layout(); }
    }, 180);
  });

  // wait (briefly) for the serif, so the name is knotted in the right letters
  const fontWait = document.fonts && document.fonts.load
    ? Promise.race([document.fonts.load('60px "Rozha One"'), new Promise((r) => setTimeout(r, 2000))])
    : Promise.resolve();
  fontWait.catch(() => {}).then(() => {
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    // web fonts and late images can change how tall the text is; the rug follows
    let lastH = field.offsetHeight, rt = 0;
    if ('ResizeObserver' in window) new ResizeObserver(() => {
      clearTimeout(rt);
      rt = setTimeout(() => { const h = field.offsetHeight; if (h !== lastH) { lastH = h; layout(); lastH = field.offsetHeight; } }, 60);
    }).observe(field);
    if (reduce) { tieRest.hidden = true; safe(place)(); } else requestAnimationFrame(frame);
  });
})();
