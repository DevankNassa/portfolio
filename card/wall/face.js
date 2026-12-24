// What a visitor's sticker looks like: the design, the top colour and the pen they picked. Saved as "fade,3,1".
import { canvas, drawSig, barcode, niceDate, rnd } from './kit.js';

export const DESIGNS = [['glitter', 'Glitter'], ['holo', 'Holo'], ['gold', 'Gold'], ['plain', 'Marker'], ['fade', 'Fade'], ['heat', 'Heat'], ['doppler', 'Doppler'], ['marble', 'Marble'], ['tiger', 'Tiger'], ['damascus', 'Damascus']];
export const COLOURS = [['#e8261c', 'Red'], ['#1746d1', 'Blue'], ['#ffd21f', 'Yellow'], ['#0f8a4b', 'Green'], ['#ff5fa8', 'Pink'], ['#111111', 'Black'], ['#ff7a18', 'Orange']];
export const PENS = [['#141414', 'Black'], ['#ffffff', 'White'], ['#e8261c', 'Red'], ['#1746d1', 'Blue']];
const SKINS = ['fade', 'heat', 'doppler', 'marble', 'tiger', 'damascus'], skin = {};
export const loadSkins = () => Promise.all(SKINS.map(async n => { const i = new Image(); i.src = `img/skins/${n}.jpg`; try { await i.decode(); skin[n] = i; } catch {} }));
export const penFor = d => ['heat', 'doppler', 'marble', 'tiger'].includes(d) ? 1 : 0; // the pen that reads best on each design
export const firstLook = no => ({ d: ['glitter', 'holo', 'gold'][no % 3], c: no % 7, p: 0 });
export const readLook = (t, no) => { const [d, c, p] = String(t || '').split(','); return DESIGNS.some(x => x[0] === d) && COLOURS[c] && PENS[p] ? { d, c: +c, p: +p } : firstLook(no); };
export const writeLook = l => `${l.d},${l.c},${l.p}`;
export const material = l => skin[l.d] ? 'gold' : l.d === 'plain' ? 'paper' : SKINS.includes(l.d) ? 'paper' : l.d; // patterns are printed on metal, like the gold one

// the signing box inside the 768 x 512 sticker
export const BOX = [61, 124, 646, 258];

// Returns the colour picture and the foil map (blue: foil, green: height, red: groove direction). flat fakes the shine for the signing sheet.
export function drawFace(p, w, flat) {
  const h = w * 2 / 3, c = canvas(w, h), d = canvas(w, h), x = c.getContext('2d'), y = d.getContext('2d'), s = w / 768, look = p.look || firstLook(p.no), img = skin[look.d], k = material(look);
  const col = COLOURS[look.c][0], onCol = look.c === 2 ? '#111' : '#fff', pen = PENS[look.p][0], edge = look.p === 1 ? '#141414' : '#ffffff', busy = !!img;
  const passes = busy || look.p === 1 ? [[26, edge], [13, pen]] : [[13, pen]];
  for (const q of [x, y]) q.scale(s, s);
  const box = (q, m, r) => { q.beginPath(); q.roundRect(m, m, 768 - 2 * m, 512 - 2 * m, r); };
  const strip = !!img || k === 'glitter'; // a pale strip keeps the barcode readable
  x.fillStyle = '#fbf9f3'; box(x, 6, 34); x.fill(); x.save(); box(x, 24, 20); x.clip();
  const g = x.createLinearGradient(0, 0, 768, 512), stops = (...a) => a.forEach((v, i) => g.addColorStop(i / (a.length - 1), v));
  if (k === 'holo') flat ? stops('#c9b8f0', '#a9e3f5', '#c6f5c4', '#fbeaa0', '#f9b8c8', '#bdb6f5', '#a8ecec') : stops('#cfd6e4', '#aab4c8'); else if (k === 'gold') flat ? stops('#c98d1d', '#f6d57c', '#d49a28', '#f3cd6b') : stops('#f1bd45', '#d99a22'); else stops('#fffdf6', '#fffdf6');
  x.fillStyle = g; x.fillRect(0, 0, 768, 512);
  if (img) x.drawImage(img, 0, 0, 768, 512);
  if (k === 'holo' && flat) { x.save(); x.fillStyle = '#5f6b70'; x.fillRect(0, 0, 768, 512); x.transform(1, 0, -.45, 1, 0, 0); for (let i = 0; i < 130; i++) { const X = i * 8 + rnd(i) * 10; x.fillStyle = `hsla(${rnd(Math.floor(i / 5), 4) * 360 + rnd(i, 2) * 50},75%,${48 + rnd(i, 3) * 38}%,${.35 + rnd(i, 5) * .6})`; x.fillRect(X, 0, 3 + rnd(i, 1) * 13, 512); } x.restore(); }
  if (k === 'glitter') { x.fillStyle = col; x.fillRect(0, 0, 768, 512); x.fillStyle = '#fffdf6'; x.fillRect(24, 122, 720, 262); if (flat) for (let i = 0; i < 700; i++) { const Y = rnd(i, 1) * 512; if (Y > 122 && Y < 384) continue; x.fillStyle = `hsla(${rnd(i, 2) * 360},90%,85%,${.25 + rnd(i, 3) * .7})`; x.fillRect(rnd(i) * 768, Y, 4, 4); } }
  if (img) { x.fillStyle = '#fffdf6'; x.fillRect(0, 382, 768, 130); }
  if (k !== 'glitter') { x.fillStyle = col; x.fillRect(0, 0, 768, 122); }
  x.fillStyle = onCol; x.textBaseline = 'middle'; x.font = '700 84px Barlow'; x.textAlign = 'left'; x.fillText('VISITOR', 52, 78);
  x.textAlign = 'right'; x.font = '400 66px Dela'; x.fillText(p.no, 714, 74);
  if (p.blank) { x.fillStyle = '#3d3d3d'; x.textAlign = 'center'; x.font = '700 58px Barlow'; x.fillText('This one’s yours', 384, 252); }
  else {
    x.fillStyle = k === 'glitter' ? onCol : '#111'; barcode(x, p.no, 52, 396, 300, 62); x.textAlign = 'right'; x.font = '700 40px Barlow'; x.fillText((p.name || 'Your name').toUpperCase(), 716, 412, 340); x.font = '600 26px Figtree'; x.fillText(niceDate(p.date), 716, 450);
    if (p.sig?.length) drawSig(x, p, ...BOX, passes);
  }
  x.restore(); if (flat) return { c };
  y.fillStyle = 'rgb(0,60,0)'; y.fillRect(0, 0, 768, 512);
  if (k !== 'paper') {
    y.save(); box(y, 24, 20); y.clip(); const f = y.createLinearGradient(0, 0, 768, 300); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgb(${20 + (i % 2 ? 190 : 0)},120,255)`);
    y.fillStyle = f; y.fillRect(0, 0, 768, 512); y.fillStyle = 'rgb(0,60,0)';
    if (k === 'glitter') y.fillRect(24, 122, 720, 262); if (k === 'gold') y.fillRect(0, 0, 768, 122); if (k === 'holo') { y.fillStyle = 'rgb(0,120,70)'; y.fillRect(0, 0, 768, 122); y.fillStyle = 'rgb(0,60,0)'; } if (strip && img) y.fillRect(0, 382, 768, 130);
    if (k !== 'glitter') { y.fillStyle = 'rgb(0,90,0)'; if (!strip) barcode(y, p.no, 52, 396, 300, 62); if (p.sig?.length) drawSig(y, p, ...BOX, passes.map(([a], i) => [a, i ? 'rgb(0,200,0)' : passes.length > 1 ? 'rgb(0,150,0)' : 'rgb(0,200,0)'])); }
    y.restore();
  }
  return { c, d };
}

// Small or off-centre signatures are blown up to fill the box, so every sticker reads from a distance.
export function fill(sig) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const l of sig) for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); c = Math.max(c, l[i]); b = Math.min(b, l[i + 1]); d = Math.max(d, l[i + 1]); }
  const s = Math.max(1, Math.min(880 / Math.max(c - a, 160), 320 / Math.max(d - b, 100))), at = (v, lo, hi, mid) => Math.round((v - (lo + hi) / 2) * s + mid), keep = s > 1.05;
  return sig.map(l => l.map((v, i) => !keep ? v : Math.min(i % 2 ? 400 : 1000, Math.max(0, i % 2 ? at(v, b, d, 200) : at(v, a, c, 500)))));
}
