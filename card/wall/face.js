// What a visitor's sticker looks like: the design, its colour and the pen they picked. Saved as "fade,3,1".
import { canvas, drawSig, rnd } from './kit.js';

export const DESIGNS = [['glitter', 'Glitter'], ['holo', 'Holo'], ['gold', 'Gold'], ['plain', 'Vinyl'], ['fade', 'Fade'], ['heat', 'Heat'], ['doppler', 'Doppler'], ['marble', 'Marble'], ['tiger', 'Tiger'], ['damascus', 'Damascus']];
export const COLOURS = [['#e8261c', 'Red'], ['#1746d1', 'Blue'], ['#ffc400', 'Yellow'], ['#0f8a4b', 'Green'], ['#ff4f9e', 'Pink'], ['#17171c', 'Black'], ['#ff6a10', 'Orange']];
export const PENS = [['#111111', 'Black'], ['#ffffff', 'White'], ['#e8261c', 'Red'], ['#1746d1', 'Blue']];
const EDGE = ['#ffffff', '#111111', '#ffffff', '#ffffff']; // the outline that makes each pen stand out
const SKINS = ['fade', 'heat', 'doppler', 'marble', 'tiger', 'damascus'], skin = {};
export const loadSkins = () => Promise.all(SKINS.map(async n => { const i = new Image(); i.src = `img/skins/${n}.jpg`; try { await i.decode(); skin[n] = i; } catch {} }));
export const penFor = d => ['holo', 'gold', 'damascus'].includes(d) ? 0 : 1; // the pen that reads best on each design
export const hasColour = d => d === 'glitter' || d === 'plain';
export const firstLook = no => { const d = ['glitter', 'holo', 'fade', 'gold', 'heat'][no % 5]; return { d, c: no % 7, p: penFor(d) }; };
export const readLook = (t, no) => { const [d, c, p] = String(t || '').split(','); return DESIGNS.some(x => x[0] === d) && COLOURS[c] && PENS[p] ? { d, c: +c, p: +p } : firstLook(no); };
export const writeLook = l => `${l.d},${l.c},${l.p}`;
export const material = l => skin[l.d] ? 'gold' : l.d === 'plain' || SKINS.includes(l.d) ? 'paper' : l.d; // patterns are printed on metal, like the gold one
const FONT = 'Lettering, "Noto Sans", system-ui, sans-serif';
export const ready = () => Promise.all(['A', 'ł'].map(t => document.fonts.load('40px Lettering', t).catch(() => {})));

// the signing box inside the 768 x 512 sticker
export const BOX = [54, 46, 660, 264];

// Returns the colour picture and the foil map (blue: foil, green: height, red: groove direction). flat fakes the shine for the signing sheet.
export function drawFace(p, w, flat) {
  const h = w * 2 / 3, c = canvas(w, h), d = canvas(w, h), x = c.getContext('2d'), y = d.getContext('2d'), s = w / 768, look = p.look || firstLook(p.no), img = skin[look.d], k = material(look);
  const col = COLOURS[look.c][0], pen = PENS[look.p][0], edge = EDGE[look.p];
  for (const q of [x, y]) { q.scale(s, s); q.lineJoin = 'round'; }
  const box = (q, m, r) => { q.beginPath(); q.roundRect(m, m, 768 - 2 * m, 512 - 2 * m, r); };
  x.fillStyle = '#fdfbf6'; box(x, 5, 58); x.fill(); x.save(); box(x, 21, 44); x.clip(); // white die-cut edge

  const g = x.createLinearGradient(0, 0, 768, 512), stops = (...a) => a.forEach((v, i) => g.addColorStop(i / (a.length - 1), v));
  if (k === 'holo') stops('#cfd6e4', '#aab4c8'); else if (k === 'gold') flat ? stops('#b9780f', '#f9dd8a', '#cf9222', '#fbe39b', '#b67a14') : stops('#f1bd45', '#d99a22'); else stops(col, col);
  x.fillStyle = g; x.fillRect(0, 0, 768, 512); if (img) x.drawImage(img, 0, 0, 768, 512);
  if (k === 'holo' && flat) { x.save(); x.fillStyle = '#5f6b70'; x.fillRect(0, 0, 768, 512); x.transform(1, 0, -.45, 1, 0, 0); for (let i = 0; i < 130; i++) { x.fillStyle = `hsla(${rnd(Math.floor(i / 5), 4) * 360 + rnd(i, 2) * 50},75%,${48 + rnd(i, 3) * 38}%,${.35 + rnd(i, 5) * .6})`; x.fillRect(i * 8 + rnd(i) * 10, 0, 3 + rnd(i, 1) * 13, 512); } x.restore(); }
  if (look.d === 'gold' && flat && x.createConicGradient) { const r = x.createConicGradient(0, 384, 250); for (let i = 0; i <= 48; i++) r.addColorStop(i / 48, i % 2 ? '#fff0a8b0' : '#8a540090'); x.fillStyle = r; x.fillRect(0, 0, 768, 512); }
  if (k === 'glitter' && flat) for (let i = 0; i < 3200; i++) { x.fillStyle = `hsla(${rnd(i, 2) * 360},85%,${70 + rnd(i, 4) * 25}%,${.15 + rnd(i, 3) ** 3 * .85})`; const r = 2 + rnd(i, 5) * 4; x.fillRect(rnd(i) * 768, rnd(i, 1) * 512, r, r); }
  if (look.d === 'plain') { // vinyl: the number again, huge, in a deeper shade
    x.save(); x.globalAlpha = look.c === 5 ? .13 : .17; x.fillStyle = look.c === 5 ? '#fff' : '#000'; x.translate(400, 268); x.rotate(-.16); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `760px ${FONT}`; const m = x.measureText(p.no).width, z = Math.min(1, 1000 / m); x.scale(z, z); x.fillText(p.no, 0, 40); x.restore(); }

  // the lettering: a big number bottom left, the name bottom right, both with a thick outline
  const words = (q, passes) => { q.textBaseline = 'alphabetic'; const word = (t, X, size, max, align) => { q.font = `${size}px ${FONT}`; const f = Math.min(1, max / q.measureText(t).width); q.font = `${size * f}px ${FONT}`; q.textAlign = align; for (const [lw, cl] of passes) { q.fillStyle = q.strokeStyle = cl; if (lw) { q.lineWidth = lw; q.strokeText(t, X, 456); } else q.fillText(t, X, 456); } };
    word(String(p.no), 54, 132, 300, 'left'); word(p.blank ? 'Yours?' : p.name || 'Your name', 714, 64, Math.max(290, 610 - Math.min(300, String(p.no).length * 96)), 'right'); };
  words(x, [[24, edge], [0, pen]]); if (p.sig?.length) drawSig(x, p, ...BOX, [[31, edge], [15, pen]]);
  x.restore(); if (flat) return { c };

  y.fillStyle = 'rgb(0,60,0)'; y.fillRect(0, 0, 768, 512);
  if (k !== 'paper') {
    y.save(); box(y, 21, 44); y.clip(); let f;
    if (look.d === 'gold' && y.createConicGradient) { f = y.createConicGradient(0, 384, 250); for (let i = 0; i <= 48; i++) f.addColorStop(i / 48, `rgb(${Math.round((i % 24) / 24 * 255)},${i % 2 ? 150 : 105},255)`); } // struck like a coin, rays from the middle
    else { f = y.createLinearGradient(0, 0, 768, 300); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgb(${20 + (i % 2 ? 190 : 0)},120,255)`); }
    y.fillStyle = f; y.fillRect(0, 0, 768, 512);
    words(y, [[24, 'rgb(0,170,0)'], [0, 'rgb(0,215,0)']]); if (p.sig?.length) drawSig(y, p, ...BOX, [[31, 'rgb(0,170,0)'], [15, 'rgb(0,215,0)']]);
    y.restore();
  }
  return { c, d };
}

// Small or off-centre signatures are blown up to fill the box, so every sticker reads from a distance.
export function fill(sig) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of sig) for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); c = Math.max(c, l[i]); b = Math.min(b, l[i + 1]); d = Math.max(d, l[i + 1]); }
  const s = Math.max(1, Math.min(880 / Math.max(c - a, 160), 340 / Math.max(d - b, 100))), at = (v, lo, hi, mid) => Math.round((v - (lo + hi) / 2) * s + mid), keep = s > 1.05;
  return sig.map(l => l.map((v, i) => !keep ? v : Math.min(i % 2 ? 400 : 1000, Math.max(0, i % 2 ? at(v, b, d, 200) : at(v, a, c, 500)))));
}
