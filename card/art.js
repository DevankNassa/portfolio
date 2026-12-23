// Sticker artwork, drawn in a 1000 x 1000 space.
// Every shape is painted twice: once in colour, once as "data" for the shader:
//   red = direction of the foil grooves or stitches (0..1 is 0..180 degrees), green = height, blue = how much foil.
const SIZE = 1024, U = SIZE / 1000, TAU = Math.PI * 2;

class Painter {
  constructor(data) {
    this.c = document.createElement('canvas');
    this.c.width = this.c.height = SIZE;
    this.x = this.c.getContext('2d', { willReadFrequently: true }); // stays in normal memory: GPU canvases can arrive blank in WebGL
    this.x.scale(U, U);
    this.x.lineJoin = this.x.lineCap = 'round';
    this.data = data;
  }
  ink(color, { a = 0, h = .5, f = 0 } = {}) {
    if (!this.data) return color;
    const w = ((a % 1) + 1) % 1;
    return `rgb(${w * 255 | 0},${h * 255 | 0},${f * 255 | 0})`;
  }
  fill(d, color, o) { this.x.fillStyle = this.ink(color, o); this.x.fill(typeof d === 'string' ? new Path2D(d) : d); return this; }
  line(d, color, w, o) { this.x.strokeStyle = this.ink(color, o); this.x.lineWidth = w; this.x.stroke(typeof d === 'string' ? new Path2D(d) : d); return this; }
  text(s, x, y, font, color, o = {}) {
    const c = this.x; c.save(); c.translate(x, y); c.rotate(o.r || 0); c.scale(o.sx || 1, 1);
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if (o.stroke) { c.strokeStyle = this.ink(o.stroke, o.so || {}); c.lineWidth = o.w; c.strokeText(s, 0, 0); }
    c.fillStyle = this.ink(color, o); c.fillText(s, 0, 0); c.restore(); return this;
  }
  at(x, y, r, s, fn) { const c = this.x; c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); fn(); c.restore(); return this; }
  clip(d, fn) { const c = this.x; c.save(); c.clip(typeof d === 'string' ? new Path2D(d) : d); fn(); c.restore(); return this; }
}
const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
// a fan of slices, each with its own groove direction, the way a cut holo foil or a CD is made
function fan(p, cx, cy, r0, r1, n, color, o, dir) {
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU, q = new Path2D(), e = TAU / n * 1.06;
    q.arc(cx, cy, r1, t, t + e); q.arc(cx, cy, r0, t + e, t, true); q.closePath();
    p.fill(q, typeof color === 'function' ? color(i) : color, { ...o, a: dir(t + e / 2, i) });
  }
}

/* ---- Instant Playlist: the app icon as a pressed record ---- */
function playlist(p) {
  const cx = 500, cy = 420;
  p.fill(circle(cx, cy, 380), '#2a1c12', { h: .3 });
  const rings = [[366, 318, '#dfeecb'], [312, 268, '#b9d08f'], [262, 222, '#e6f3d6'], [216, 178, '#b9d08f']];
  rings.forEach(([b, a, c], k) => fan(p, cx, cy, a, b, 256, c, { f: 1, h: .55 }, t => t / Math.PI + .5 + k * .035));
  p.fill(circle(cx, cy, 168), '#d4602c', { h: .62 });
  p.line(circle(cx, cy, 150), '#f5ead8', 7, { h: .7 });
  // the switch from the icon, flipped on
  p.at(cx, cy, -.7, 1, () => {
    p.fill(box(-116, -56, 232, 112, 56), '#2a1c12', { h: .35 });
    p.fill(box(-106, -46, 212, 92, 46), '#f5ead8', { h: .7 });
    p.fill(circle(58, 0, 33), '#d4602c', { h: .95 });
  });
  p.at(500, 780, -.06, 1, () => {
    const f = '400 172px Caprasimo';
    for (const [c, w, o] of [['#2a1c12', 62, { h: .4 }], ['#d4602c', 34, { h: .6 }]])
      p.text('Instant', 0, -34, f, c, { stroke: c, w, so: o, ...o }).text('Playlist', 0, 116, f, c, { stroke: c, w, so: o, ...o });
    p.text('Instant', 0, -34, f, '#fff6e4', { h: .95 }).text('Playlist', 0, 116, f, '#fff6e4', { h: .95 });
  });
}

/* ---- Saltdle: the Anti-Chemist, finally with something in his hand ---- */
function saltdle(p) {
  const K = '#0b0b14';
  // burst behind him
  for (let i = 0; i < 18; i++) {
    const t = i / 18 * TAU, q = new Path2D(), e = TAU / 36, R = i % 2 ? 415 : 446;
    q.moveTo(500, 430); q.arc(500, 430, R, t - e, t + e); q.closePath();
    p.fill(q, i % 2 ? '#ffd92e' : '#ff9d1c', { f: .55, a: t / Math.PI, h: .4 });
  }
  p.at(500, 430, 0, 4.1, () => {
    const c = p.x; c.translate(-80, -92);
    p.fill('M14 190 Q22 130 80 122 Q138 130 146 190 Z', '#222c57', { h: .5 }).line('M14 190 Q22 130 80 122 Q138 130 146 190 Z', K, 4.5, {});
    const hood = 'M24 92 Q20 34 74 14 Q88 4 96 18 Q140 32 136 92 Q134 132 80 136 Q26 132 24 92 Z';
    p.fill(hood, '#2b386e', { h: .6 });
    p.clip(hood, () => p.fill('M100 10 Q150 40 140 140 L112 136 Q132 70 88 26 Z', '#1a2247', { h: .5 }).fill('M30 86 Q32 44 66 26 Q44 50 40 92 Z', '#5468b4', { h: .7 }));
    p.line(hood, K, 4.5, {});
    p.fill('M38 94 Q38 44 80 40 Q122 44 122 94 Q118 126 80 128 Q42 126 38 94 Z', '#080a16', { h: .2 });
    // glasses, lit from below by the flask
    for (const x of [46, 86]) {
      p.fill(box(x, 70, 30, 21, 7), '#7dffb0', { h: .8 });
      p.fill(`M${x + 4} 89 L${x + 15} 72 L${x + 22} 72 L${x + 11} 89 Z`, '#f2fff7', { h: .85 });
      p.line(box(x, 70, 30, 21, 7), '#0f7a4a', 3, { h: .9 });
    }
    p.line('M76 79 Q81 75 86 79', '#0f7a4a', 3, { h: .9 });
    p.line('M44 63 L72 67', '#7dffb0', 3.4, { h: .7 }).line('M116 57 L90 66', '#7dffb0', 3.4, { h: .7 });
    // grin
    const g = 'M58 102 Q82 112 108 97 Q104 121 82 121 Q63 120 58 102 Z';
    p.fill(g, '#f2fff7', { h: .7 }).line('M70 106 L71 119 M82 108 L83 121 M95 104 L95 118', K, 1.8, {}).line(g, '#0f7a4a', 2.4, {});
    // flask
    p.at(128, 142, .2, 1, () => {
      const fl = 'M-9 -38 L-9 -12 L-32 26 Q-38 38 -25 38 L25 38 Q38 38 32 26 L9 -12 L9 -38 Z';
      p.line(fl, K, 9, {});
      p.fill(fl, '#d9fbe8', { h: .6 });
      p.clip(fl, () => p.fill('M-40 6 Q-20 -4 0 6 T40 4 L40 42 L-40 42 Z', '#13d977', { f: 1, a: .2, h: .75 }));
      p.fill(circle(-8, 18, 5), '#c4ffdf', { h: .95, f: 1, a: .6 }).fill(circle(10, 25, 3.5), '#c4ffdf', { h: .95, f: 1, a: .6 }).fill(circle(1, -4, 3), '#13d977', { h: .9, f: 1 });
      p.fill(box(-14, -44, 28, 9, 4), '#f2fff7', { h: .9 }).line(box(-14, -44, 28, 9, 4), K, 3, {});
      p.line('M-19 22 L-6 1', '#ffffff', 4, { h: .95 });
      p.fill('M-46 14 Q-46 2 -34 4 Q-22 8 -24 16 Q-22 26 -34 28 Q-46 28 -46 14 Z', '#e0b48c', { h: .8 }).line('M-24 16 Q-22 26 -34 28 Q-46 28 -46 14 Q-46 2 -34 4 Q-22 8 -24 16 M-25 12 L-35 13 M-25 20 L-35 20', K, 3, {});
    });
  });
  p.at(470, 868, -.07, 1, () => {
    p.fill('M-352 -112 L346 -124 L372 88 L-372 100 Z', K, { h: .4 });
    p.fill('M-338 -98 L334 -110 L356 74 L-356 86 Z', '#fff04a', { h: .6 });
    p.text('SALTDLE', 0, 54, '400 176px Marker', '#e0241c', { stroke: K, w: 22, so: { h: .7 }, h: .95 });
  });
}

/* ---- Kosh ("treasury"): a vault door struck in gold ---- */
function kosh(p) {
  const G = '#ffc23d', D = '#8a4b05', L = '#ffe08a', cx = 500, cy = 430, g = (h, a = 0) => ({ f: 1, h, a });
  const teeth = new Path2D();
  for (let i = 0; i <= 72; i++) { const t = i / 72 * TAU, r = i % 2 ? 420 : 398; teeth[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
  p.fill(teeth, G, g(.5));
  p.fill(circle(cx, cy, 380), D, g(.12)).fill(circle(cx, cy, 366), G, g(.62));
  for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * TAU, x = cx + Math.cos(t) * 322, y = cy + Math.sin(t) * 322; p.fill(circle(x, y, 29), D, g(.35)).fill(circle(x, y, 23), L, g(.95)); }
  p.fill(circle(cx, cy, 274), D, g(.2)).fill(circle(cx, cy, 262), G, g(.45));
  fan(p, cx, cy, 120, 252, 48, i => i % 2 ? '#ffb01f' : '#ffd467', { f: 1 }, (t, i) => i / 48);
  if (p.data) fan(p, cx, cy, 120, 252, 48, '', { f: 1, h: .47 }, (t, i) => i / 48);
  // handle: five spokes
  for (let i = 0; i < 5; i++) p.at(cx, cy, i / 5 * TAU - Math.PI / 2, 1, () => {
    p.fill(box(40, -27, 182, 54, 27), D, g(.3)).fill(box(40, -20, 175, 40, 20), L, g(.85)).fill(circle(210, 0, 40), D, g(.35)).fill(circle(210, 0, 33), L, g(1));
  });
  p.fill(circle(cx, cy, 98), D, g(.3)).fill(circle(cx, cy, 88), G, g(.9)).fill(circle(cx, cy, 52), D, g(.6)).fill(circle(cx, cy, 45), L, g(1));
  const f = '400 236px Dela';
  p.fill(box(300, 800, 400, 80, 0), G, g(.55));
  p.text('Kosh', 500, 900, f, D, { stroke: D, w: 74, so: g(.2), ...g(.2), sx: 1.12 });
  p.text('Kosh', 500, 900, f, G, { stroke: G, w: 46, so: g(.55), ...g(.55), sx: 1.12 });
  p.text('Kosh', 500, 900, f, D, { stroke: D, w: 14, so: g(.35), ...g(.35), sx: 1.12 });
  p.text('Kosh', 500, 900, f, L, { ...g(1), sx: 1.12 });
}

/* ---- The Lottery: two pictures behind one ribbed lens ---- */
function lottery(p, win) {
  const K = '#17090a', R = win ? '#ffc400' : '#e3202b', R2 = win ? '#ff8a00' : '#a80f1e', o = win ? .8 : 0;
  // lever
  p.line('M812 560 L905 560 L905 300', K, 62, {}).line('M812 560 L905 560 L905 300', '#c9ced6', 34, { h: .7 });
  p.fill(circle(905, win ? 330 : 270, 66), K, {}).fill(circle(905, win ? 330 : 270, 50), win ? '#e3202b' : '#ffc400', { h: .9 }).fill(circle(888, win ? 312 : 252, 14), '#fff', { h: .95 });
  const body = 'M110 920 L110 330 Q110 80 460 80 Q810 80 810 330 L810 920 Q810 950 780 950 L140 950 Q110 950 110 920 Z';
  p.line(body, K, 34, {}).fill(body, R, { h: .5, f: o, a: .25 });
  p.clip(body, () => {
    p.fill('M690 60 L830 60 L830 960 L690 960 Z', R2, { h: .5, f: o, a: .6 });
    if (win) for (let i = 0; i < 24; i++) { const t = i / 24 * TAU, q = new Path2D(); q.moveTo(460, 540); q.arc(460, 540, 700, t, t + TAU / 48); q.closePath(); p.fill(q, '#fff09a', { f: 1, a: i / 24 }); }
  });
  // sign
  p.text('The', 460, 206, '400 78px Dela', '#fff', { stroke: K, w: 22, h: .9 });
  p.text('Lottery', 460, 330, '400 132px Dela', '#fff', { stroke: K, w: 30, h: .9, so: { h: .6 } });
  // window
  p.fill(box(150, 400, 620, 300, 34), K, { h: .2 });
  for (let i = 0; i < 3; i++) {
    const x = 172 + i * 196;
    p.fill(box(x, 422, 184, 256, 18), '#fffdf2', { h: .5 });
    const s = 'M34 0 L162 0 L162 44 Q104 112 98 196 L38 196 Q46 112 98 56 L34 56 Z';
    if (win || i < 2) p.at(x - 5, 452, 0, 1, () => p.line(s, K, 22, {}).fill(s, '#e3202b', { h: .9, f: win ? 1 : 0, a: i / 3 }));
    else p.at(x + 92, 552, .35, 1, () => { // the lemon
      const l = 'M-82 0 Q-70 -14 -58 -34 Q-32 -66 0 -66 Q36 -66 58 -34 Q68 -14 84 -4 Q88 6 78 12 Q66 20 58 34 Q34 66 0 66 Q-36 66 -58 34 Q-66 18 -82 0 Z';
      p.line(l, K, 20, {}).fill(l, '#ffd91f', { h: .85 }).fill('M-34 -34 Q-14 -50 8 -48 Q-20 -36 -34 -14 Z', '#fffbd0', { h: .95 });
    });
  }
  p.line('M150 552 L770 552', win ? '#fff' : '#e3202b', 5, { h: .7 });
  // tray
  p.fill(box(150, 742, 620, 156, 30), K, { h: .2 });
  p.text(win ? 'Jackpot' : 'So close', 460, 858, `400 ${win ? 118 : 104}px Dela`, win ? '#ffe23d' : '#fff', { h: .8, f: win ? 1 : 0, a: .5 });
}

/* ---- Saanjh ("dusk"): a stitched patch ---- */
function saanjh(p) {
  const arch = i => `M${110 + i} ${900 - i} L${110 + i} 480 Q${110 + i} ${90 + i} 500 ${90 + i} Q${890 - i} ${90 + i} ${890 - i} 480 L${890 - i} ${900 - i} Z`;
  p.line(arch(0), '#1d2a5c', 74, { a: .5, h: .85, f: .5 }).fill(arch(0), '#1d2a5c', { a: .5, h: .85, f: .5 });
  p.fill(arch(28), '#0f1738', { h: .2 });
  p.clip(arch(38), () => {
    p.fill(box(0, 0, 1000, 1000, 0), '#4a2a7a', { a: 0, h: .45 });
    [['#8c3486', 250], ['#d1456f', 345], ['#f0703f', 435], ['#ffa43a', 520]].forEach(([c, y], i) =>
      p.fill(`M0 ${y} Q250 ${y - 40} 500 ${y} T1000 ${y} L1000 1000 L0 1000 Z`, c, { a: .02 * (i + 1), h: .47 + i * .02 }));
    fan(p, 500, 510, 0, 205, 60, '#ffe04d', { h: .7 }, t => t / Math.PI);
    p.fill('M0 610 L1000 610 L1000 1000 L0 1000 Z', '#26356f', { a: 0, h: .4 });
    // headboard, pillows, mattress, duvet
    p.fill(box(196, 470, 608, 330, 48), '#6b3218', { a: .5, h: .6 });
    p.fill(box(222, 496, 556, 300, 34), '#a0552b', { a: .5, h: .68 });
    p.fill(box(240, 552, 246, 140, 52), '#fff4dd', { a: .1, h: .85 }).fill(box(514, 552, 246, 140, 52), '#fff4dd', { a: .9, h: .85 });
    p.fill('M190 700 Q200 646 270 652 Q500 690 730 652 Q800 646 810 700 L846 868 L154 868 Z', '#2f7fd0', { a: .42, h: .9 });
    p.fill('M190 700 Q200 646 270 652 Q500 690 730 652 Q800 646 810 700 L814 726 Q500 764 186 726 Z', '#bfe0f7', { a: .05, h: .97 });
    p.line('M330 752 Q318 810 300 868 M500 762 L500 868 M670 752 Q682 810 700 868', '#1f5ea6', 9, { a: .1, h: .7 });
  });
  p.text('Saanjh', 500, 958, '400 168px Caprasimo', '#1d2a5c', { stroke: '#1d2a5c', w: 66, a: .5, h: .85, so: { a: .5, h: .85 } });
  p.text('Saanjh', 500, 958, '400 168px Caprasimo', '#ffe9c2', { a: .15, h: 1 });
}

// cut a white vinyl border around the artwork (or none, for the patch)
function dieCut(draw, border) {
  const col = new Painter(false), dat = new Painter(true);
  for (const p of [col, dat]) { p.x.translate(500, 500); p.x.scale(.9, .9); p.x.translate(-500, -500); draw(p); }
  const out = new Painter(false), x = out.x; x.setTransform(1, 0, 0, 1, 0, 0);
  if (border) {
    for (let i = 0; i < 64; i++) x.drawImage(col.c, Math.cos(i / 64 * TAU) * border, Math.sin(i / 64 * TAU) * border);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, SIZE, SIZE); x.globalCompositeOperation = 'source-over';
  }
  x.drawImage(col.c, 0, 0);
  const base = new Painter(true), y = base.x; y.setTransform(1, 0, 0, 1, 0, 0);
  y.fillStyle = 'rgb(0,110,0)'; y.fillRect(0, 0, SIZE, SIZE); y.drawImage(dat.c, 0, 0);
  return { color: out.c, data: base.c };
}

export function makeArt() {
  const a = dieCut(p => lottery(p, false), 24), b = dieCut(p => lottery(p, true), 24);
  return {
    playlist: dieCut(playlist, 24), saltdle: dieCut(saltdle, 24), kosh: dieCut(kosh, 0),
    lottery: { color: a.color, data: a.data, color2: b.color, data2: b.data }, saanjh: dieCut(saanjh, 0),
  };
}
