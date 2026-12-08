/* The rug on the home page.
   The page is laid out as normal HTML. This script reads where the panels, pictures, medallions
   and the name sit, designs a navy-and-ivory floral rug around them, and knots it row by row
   just ahead of the reader. Text and pictures appear as the rows under them are knotted.
   The rug is the same for every visitor. Only canvas tiles near the screen are kept in memory. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const rug = $('#rug'), tilesEl = $('#tiles'), loom = $('#loom'), shuttle = $('#shuttle'), field = $('#field');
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
    N: '#0e1530', // navy-black, outlines
    F: '#16234a', // field navy
    G: '#1f3063', // field, one shade up (tonal pattern)
    D: '#26407e', // indigo, border ground
    B: '#3f64a8', // mid blue
    L: '#86a7d4', // light blue
    Q: '#c3d3e8', // pale blue
    P: '#efe6d3', // ivory
    W: '#f7f2e8', // bleached ivory
    S: '#7d8595', // slate
  };
  const KEYS = Object.keys(HEX);
  const PAL = KEYS.map((key) => [1, 3, 5].map((i) => parseInt(HEX[key].slice(i, i + 2), 16)));
  const I = {}; KEYS.forEach((key, i) => (I[key] = i + 1)); // 0 means "nothing painted here"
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
  // icons are drawn with these letters; ICON_INK maps them onto the rug's blues
  const ICON_INK = { k: 'N', r: 'B', b: 'D', y: 'L', p: 'W', a: 'S', d: 'D' };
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
      ......kaak......
      .....kkkkkk.....
      ......kaak......
      .....kkkkkk.....
      .......kk.......`),
  };

  // The name, drawn knot by knot for this grid: 14 rows, baseline on the last row.
  const NAME_FONT = {
    D: M(`
      ########...
      .##....##..
      .##.....##.
      .##......##
      .##......##
      .##......##
      .##......##
      .##......##
      .##......##
      .##......##
      .##......##
      .##.....##.
      .##....##..
      ########...`),
    e: M(`
      .........
      .........
      .........
      .........
      ..#####..
      .##...##.
      ##.....##
      ##.....##
      #########
      ##.......
      ##.......
      ##.....#.
      .##...##.
      ..#####..`),
    v: M(`
      ..........
      ..........
      ..........
      ..........
      ###....###
      .##....##.
      .##....##.
      ..##..##..
      ..##..##..
      ..##..##..
      ...####...
      ...####...
      ....##....
      ....##....`),
    a: M(`
      .........
      .........
      .........
      .........
      .######..
      ##....##.
      ......##.
      ......##.
      .#######.
      ##....##.
      ##....##.
      ##....##.
      ##...###.
      .####.###`),
    n: M(`
      ...........
      ...........
      ...........
      ...........
      ###.####...
      .###...##..
      .##.....##.
      .##.....##.
      .##.....##.
      .##.....##.
      .##.....##.
      .##.....##.
      .##.....##.
      ####...####`),
    k: M(`
      ###.......
      .##.......
      .##.......
      .##.......
      .##..####.
      .##...##..
      .##..##...
      .##.##....
      .####.....
      .##.##....
      .##..##...
      .##...##..
      .##....##.
      ####..####`),
    N: M(`
      ###......####
      .###......##.
      .####.....##.
      .##.##....##.
      .##.##....##.
      .##..##...##.
      .##..##...##.
      .##...##..##.
      .##...##..##.
      .##....##.##.
      .##....##.##.
      .##.....####.
      .##......###.
      ####......##.`),
    s: M(`
      ........
      ........
      ........
      ........
      .######.
      ##....##
      ##......
      .####...
      ...####.
      ......##
      ......##
      ##....##
      ##....##
      .######.`),
  };
  const MINI = { // 3x5 digits
    0: M(`###\n#.#\n#.#\n#.#\n###`), 1: M(`.#.\n##.\n.#.\n.#.\n###`), 2: M(`###\n..#\n###\n#..\n###`),
    3: M(`###\n..#\n###\n..#\n###`), 4: M(`#.#\n#.#\n###\n..#\n..#`), 5: M(`###\n#..\n###\n..#\n###`),
    6: M(`###\n#..\n###\n#.#\n###`), 7: M(`###\n..#\n..#\n..#\n..#`), 8: M(`###\n#.#\n###\n#.#\n###`),
    9: M(`###\n#.#\n###\n..#\n###`),
  };
  // a tulip for the border, petals first, stem last
  const TULIP = {
    9: M(`
      Q...Q...Q
      QL..Q..LQ
      QLL.P.LLQ
      .QLLPLLQ.
      .QLLPLLQ.
      ..QLLLQ..
      ...QQQ...
      ....B....
      ...BBB...`),
    7: M(`
      Q..Q..Q
      QL.Q.LQ
      QLLPLLQ
      .QLPLQ.
      ..QQQ..
      ...B...
      ..BBB..`),
  };

  // ---------- two sizes of rug ----------
  const CONF = {
    desk: {
      k: 5, gutter: 40, over: 22, M: 17, flower: 4, vineA: 4, vineP: 30, lattice: 16, notch: 3, gulR: 32,
      frame: ['Q', 'D', 'L', 'D'],
      bands: [['line', 1, 'N'], ['beads', 3], ['line', 1, 'Q'], ['main', 17], ['line', 1, 'Q'], ['zig', 5], ['line', 1, 'L'], ['line', 1, 'N']],
    },
    mob: {
      k: 3, gutter: 0, over: 0, M: 11, flower: 3, vineA: 3, vineP: 22, lattice: 12, notch: 2, gulR: 21,
      frame: ['Q', 'D', 'L'],
      bands: [['line', 1, 'N'], ['beads', 2], ['line', 1, 'Q'], ['main', 11], ['line', 1, 'Q'], ['line', 1, 'N']],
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
  let overlay = new Uint8Array(0), abrash = new Float32Array(0), keepClear = [], clearCache = new Map();
  let tiles = [], sprite = null;
  let tied = 0, total = 0, done = false, gen = 0;
  let panels = [], pics = [];
  let phase = 0;

  function put(c, r, idx) { if (c >= 0 && r >= 0 && c < cols && r < rows) overlay[r * cols + c] = idx; }
  // places the field pattern stays out of (around panels, medallions and the name)
  const clearBox = (c0, r0, c1, r1) => keepClear.push((c, r) => c >= c0 && c <= c1 && r >= r0 && r <= r1);
  const cleared = (c, r) => keepClear.some((f) => f(c, r));
  function clearNear(c, r, R) { // is any part of a motif this big, centred here, in a kept-clear place?
    const key = c * 131072 + r;
    let v = clearCache.get(key);
    if (v === undefined) {
      v = false;
      for (const a of [-R, 0, R]) for (const b of [-R, 0, R]) if (cleared(c + a, r + b)) v = true;
      clearCache.set(key, v);
    }
    return v;
  }

  // ---------- motifs ----------
  function rosette(dx, dy, R) {
    const d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    const s = R * (0.66 + 0.34 * Math.abs(Math.cos(2 * th)));
    if (d > s + 0.35) return 0;
    if (d > s - 0.9) return I.Q;
    if (d <= Math.max(0.6, R * 0.28)) return I.P;
    return I.L;
  }
  function spriteAt(grid, x, y) {
    const row = grid[y];
    if (!row) return 0;
    const ch = row[x];
    return ch && ch !== '.' ? I[ch] : 0;
  }

  // ---------- the border: a vine with rosettes and tulips, between guard stripes ----------
  function mainIdx(c, r, X, Y) {
    const W = cf.M, mc = (W - 1) >> 1, e = mainS + W;
    if (X < e && Y < e) return rosette(X - mainS - mc, Y - mainS - mc, mc - 1) || I.D;
    let along, L, across;
    if (Y < e) { along = c - e; L = cols - 2 * e; across = Y - mainS - mc; }
    else { along = r - e; L = rows - 2 * e; across = X - mainS - mc; }
    const m = Math.max(1, Math.round(L / cf.vineP)), p = L / m;
    // flowers sit in the loops of the vine, alternating rosette and tulip
    const j = Math.round((along - p / 4) / (p / 2));
    const ac = Math.round(p / 4 + (j * p) / 2), s = j % 2 === 0 ? 1 : -1;
    const fy = cf === CONF.desk ? 2 : 1;
    const dx = along - ac, dy = across + s * fy, R = cf.flower;
    if (Math.abs(dx) <= R && Math.abs(dy) <= R) {
      const v = j % 2 === 0 ? rosette(dx, dy, R) : spriteAt(TULIP[2 * R + 1], dx + R, R - dy);
      if (v) return v;
    }
    const ys = cf.vineA * Math.sin((along / p) * 2 * Math.PI);
    if (Math.abs(across - ys) < 0.62) return I.L; // the vine
    // a leaf where the vine crosses the middle
    const z = Math.round(along / (p / 2)), dz = along - Math.round((z * p) / 2);
    if (Math.abs(dz) <= 1 && Math.abs(across - ys) < 1.7 && (across - ys) * (z % 2 ? 1 : -1) > 0) return I.B;
    return I.D;
  }

  function borderIdx(c, r, X, Y, d) {
    const [type, u, w, col] = depth[d];
    const t = Y <= X ? c : r;
    if (type === 'line') return I[col];
    if (type === 'beads') { if (u !== w >> 1) return I.N; return t % 3 === 1 ? I.P : I.B; }
    if (type === 'zig') {
      const h = Math.abs((t % 8) - 4);
      if (u === h) return I.L;
      if ((h === 0 && u === 3) || (h === 4 && u === 1)) return I.P;
      return I.F;
    }
    return mainIdx(c, r, X, Y);
  }

  // ---------- the field: navy, a tonal diamond lattice, rosettes at the crossings ----------
  function fieldIdx(c, r) {
    const fx = c - B, fy = r - B;
    // diamond lattice
    const g = cf.lattice, U = fx + fy, V = fx - fy;
    const um = ((U % g) + g) % g, vm = ((V % g) + g) % g;
    const u = um > g / 2 ? um - g : um, v = vm > g / 2 ? vm - g : vm;
    const ndx = (u + v) / 2, ndy = (u - v) / 2; // offset from the nearest crossing
    const R = cf === CONF.desk ? 3 : 2;
    if (Math.abs(ndx) <= R && Math.abs(ndy) <= R) {
      const nc = c - ndx, nr = r - ndy;
      const whole = nc - R >= B && nr - R >= B && nc + R < cols - B && nr + R < rows - B;
      if (whole && !clearNear(nc, nr, R)) {
        const accent = ((U - u) / g) % 2 === 0 && ((V - v) / g) % 2 === 0; // every other crossing, both ways
        const ro = rosette(ndx, ndy, R);
        if (ro) return accent ? ro : ro === I.P ? I.B : I.G;
      }
    }
    if ((u === 0 || v === 0) && !cleared(c, r)) return I.G;
    return I.F;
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
  // a frame with notched corners; rings[] from the outside in, then the fill
  function paintFrame(b, rings, fill) {
    const n = cf.notch;
    for (let y = b.r0; y < b.r1; y++) for (let x = b.c0; x < b.c1; x++) {
      const ex = Math.min(x - b.c0, b.c1 - 1 - x), ey = Math.min(y - b.r0, b.r1 - 1 - y);
      const e = Math.min(ex, ey, ex + ey - n);
      if (e < 0) continue;
      put(x, y, e < rings.length ? I[rings[e]] : I[fill]);
    }
    clearBox(b.c0 - 2, b.r0 - 2, b.c1 + 1, b.r1 + 1);
  }
  const paintPanel = (b) => paintFrame(b, cf.frame, 'P');

  // the medallion: eight lobes, a dotted band, an ivory centre, a pendant above and below
  const lobe = (th, R) => R * (0.93 + 0.07 * Math.cos(8 * th));
  function gulKnot(dx, dy, R) {
    const d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), rr = lobe(th, R);
    if (d <= rr) {
      const e = rr - d;
      if (e < 1) return I.Q;
      if (e < 2) return I.D;
      if (e < 4) {
        const a = (((th / (2 * Math.PI)) * 44) % 1 + 1) % 1;
        return e >= 2.5 && e < 3.5 && a < 0.4 ? I.P : I.B;
      }
      if (e < 5) return I.N;
      if (e < 6) return I.L;
      return I.P;
    }
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax <= 4) {
      const py = ay - R;
      if (py > 0) {
        if (ax === 0 && py <= 2.5) return I.L;
        const dd = ax + Math.abs(py - 6);
        if (dd <= 3) return dd === 3 ? I.Q : dd === 0 ? I.P : I.B;
        if (ax === 0 && py > 9 && py <= 10.5) return I.L;
      }
    }
    if (ay === 0 && ax > R && ax <= R + 3) return I.L;
    return 0;
  }
  function paintGul(b) {
    const cx = b.c0 + Math.floor((b.c1 - b.c0) / 2), cy = b.r0 + Math.floor((b.r1 - b.r0) / 2), R = cf.gulR;
    for (let dy = -R - 11; dy <= R + 11; dy++) for (let dx = -R - 4; dx <= R + 4; dx++) {
      const col = gulKnot(dx, dy, R);
      if (col) put(cx + dx, cy + dy, col);
    }
    const icon = ICONS[b.el.dataset.motif];
    if (icon) {
      const h = icon.length, w = Math.max(...icon.map((row) => row.length));
      const inside = (px, py) => Math.hypot(px, py) < lobe(Math.atan2(py, px), R) - 6.5;
      const fits = (z) => icon.every((row, y) => [...row].every((ch, x) => ch === '.' || [0, z - 1].every((a) => [0, z - 1].every((c) =>
        inside(Math.floor(-(w * z) / 2) + x * z + c, Math.floor(-(h * z) / 2) + y * z + a)))));
      let s = 1;
      while (s < 3 && fits(s + 1)) s++;
      const ox = cx + Math.floor(-(w * s) / 2), oy = cy + Math.floor(-(h * s) / 2);
      icon.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) put(ox + x * s + c, oy + y * s + a, I[ICON_INK[ch]]);
      }));
    }
    keepClear.push((c, r) => {
      const dx = c - cx, dy = r - cy, ax = Math.abs(dx), ay = Math.abs(dy);
      return Math.hypot(dx, dy) <= R + 2.5 || (ax <= 5 && ay <= R + 12) || (ay <= 1 && ax <= R + 5);
    });
  }

  // the name, in ivory with a blue shadow, two lines, in a cartouche
  const NAME = ['Devank', 'Nassa'];
  const lineWidth = (l) => [...l].reduce((w, ch) => w + NAME_FONT[ch][0].length + 1, -1);
  const NAME_PAD = 8; // frame and breathing room, in knots, on each side
  function nameScale(widthKnots) {
    const w = Math.max(...NAME.map(lineWidth));
    return Math.max(1, Math.min(3, Math.floor((widthKnots - 2 * NAME_PAD) / w)));
  }
  const nameRows = (s) => (2 * 14 + 4) * s + s + 2 * NAME_PAD;
  function paintName(b) {
    paintFrame(b, ['Q', 'F', 'D'], 'F');
    const s = nameScale(b.c1 - b.c0), H = (2 * 14 + 4) * s;
    const top = b.r0 + Math.floor((b.r1 - b.r0 - H - s) / 2), mid = b.c0 + Math.floor((b.c1 - b.c0) / 2);
    const pts = [];
    NAME.forEach((line, li) => {
      let x = mid - Math.floor((lineWidth(line) * s) / 2);
      const y = top + li * 18 * s;
      for (const ch of line) {
        const g = NAME_FONT[ch];
        g.forEach((row, gy) => [...row].forEach((v, gx) => {
          if (v === '#') for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) pts.push(x + gx * s + c, y + gy * s + a);
        }));
        x += (g[0].length + 1) * s;
      }
      // a small rosette either side of the line, if there is room
      const R = 2 + s, half = Math.floor((lineWidth(line) * s) / 2) + 3 * s + R + 1, cyR = y + 8 * s;
      if (mid - half - R > b.c0 + 4) for (const sx of [-1, 1]) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const v = rosette(dx, dy, R);
        if (v) put(mid + sx * half + dx, cyR + dy, v);
      }
    });
    for (let i = 0; i < pts.length; i += 2) for (let o = 1; o <= s; o++) put(pts[i] + o, pts[i + 1] + o, I.B);
    for (let i = 0; i < pts.length; i += 2) put(pts[i], pts[i + 1], I.W);
  }

  function paintYear(b, text) {
    const s = 2, w = text.length * 4 * s - s, h = 5 * s;
    const x0 = b.c0 + Math.floor((b.c1 - b.c0 - w) / 2), y0 = b.r0 + Math.floor((b.r1 - b.r0 - h) / 2);
    const pts = [];
    [...text].forEach((ch, i) => MINI[ch].forEach((row, gy) => [...row].forEach((v, gx) => {
      if (v === '#') for (let a = 0; a < s; a++) for (let c = 0; c < s; c++) pts.push(x0 + i * 4 * s + gx * s + c, y0 + gy * s + a);
    })));
    for (let i = 0; i < pts.length; i += 2) put(pts[i] + 1, pts[i + 1] + 1, I.L);
    for (let i = 0; i < pts.length; i += 2) put(pts[i], pts[i + 1], I.D);
  }

  function paintPic(b, rr) {
    const el = b.el, img = el.querySelector('img');
    if (el.classList.contains('framed')) {
      for (let y = b.r0 - 2; y < b.r1 + 2; y++) for (let x = b.c0 - 2; x < b.c1 + 2; x++) {
        const ring = Math.max(b.c0 - x, x - (b.c1 - 1), b.r0 - y, y - (b.r1 - 1));
        if (ring === 1) put(x, y, I.N); else if (ring === 2) put(x, y, I.L);
      }
    }
    // put the sharp picture exactly over its knots
    const er = el.getBoundingClientRect();
    img.style.left = b.c0 * k - (er.left - rr.left) + 'px';
    img.style.top = b.r0 * k - (er.top - rr.top) + 'px';
    img.style.width = (b.c1 - b.c0) * k + 'px';
    img.style.height = (b.r1 - b.r0) * k + 'px';
    pics.push({ el, b, bottom: b.r1 * k, dev: el.classList.contains('developed') });
    const myGen = gen;
    const sample = safe(() => {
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
    });
    img.loading = 'eager';
    if (img.complete && img.naturalWidth) sample(); else img.addEventListener('load', sample, { once: true });
  }

  // ---------- drawing knots ----------
  function makeSprite(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.10)';
    g.beginPath(); g.ellipse(n * 0.3, n * 0.46, n * 0.27, n * 0.44, -0.38, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.12)';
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
    s.setProperty('--over', cf.over + 'px');
    s.setProperty('--gul-w', (2 * cf.gulR + 9) * k + 'px'); s.setProperty('--gul-h', (2 * cf.gulR + 25) * k + 'px');
    s.width = cols * k + 'px';

    const nameEl = $('#name');
    nameEl.style.height = nameRows(nameScale(Math.floor(nameEl.clientWidth / k))) * k + 'px';
    $('#year').style.height = 14 * k + 'px';

    s.height = 'auto';
    rows = Math.ceil(field.offsetHeight / k);
    s.height = rows * k + 'px';
    total = rows * cols;

    const rnd = mulberry(SEED);
    const raw = Array.from({ length: rows + 30 }, () => rnd() * 2 - 1);
    abrash = new Float32Array(rows);
    for (let r = 0; r < rows; r++) { let a = 0; for (let j = 0; j < 30; j++) a += raw[r + j]; abrash[r] = 1 + 0.45 * (a / 30); }

    overlay = new Uint8Array(cols * rows); keepClear = []; clearCache = new Map(); pics = [];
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
    if (tied >= total && !done) { done = true; rug.classList.add('done'); }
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
    if (tied >= total) return;
    const top = rug.getBoundingClientRect().top;
    const want = Math.max(0, Math.min(rows, Math.ceil((innerHeight - 70 - top) / k))) * cols;
    if (tied >= want) return;
    const distPx = ((want - tied) / cols) * k;
    const v = Math.max(260, Math.min(9000, distPx * 1.6)); // px per second
    const n = Math.min(want - tied, Math.max(1, Math.round((v * dt / k) * cols)));
    tieRange(tied, tied + n); tied += n;
    phase += dt * 7;
    shuttle.style.transform = `translate3d(${((0.5 - 0.5 * Math.cos(phase)) * (cols * k - 62)).toFixed(1)}px,0,0)`;
    place();
  }

  addEventListener('scroll', safe(() => { if (tiles.length) updateLive(); }), { passive: true });

  let lastW = document.documentElement.clientWidth, timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const w = document.documentElement.clientWidth;
      if (w !== lastW) { lastW = w; layout(); }
    }, 180);
  });

  // wait (briefly) for the web fonts, so the text is measured at its final size
  const fontWait = document.fonts && document.fonts.load
    ? Promise.race([
      Promise.all(['20px "Rozha One"', '17px "Hind"', '14px "Courier Prime"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2000)),
    ])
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
    if (reduce) safe(place)(); else requestAnimationFrame(frame);
  });
})();
