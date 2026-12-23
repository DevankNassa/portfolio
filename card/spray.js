// The line on the back, sprayed over the steel in fat brush letters.
const W = 5.5, H = 4.95, K = 240, TOP = .42, BOT = .38; // card units, pixels per unit, and room for tall letters and drips
export const SPRAY = { w: W, h: H, top: TOP / H, bot: BOT / H };

// one spray can per line: the paint, and the lighter tone where the light catches it
export const CANS = [['#f4f1ea', '#ffffff'], ['#ffc81f', '#fff3a6'], ['#4fe39a', '#d3ffe6'], ['#ff7452', '#ffd0bd'], ['#6fc6ff', '#e2f5ff']];

export function spray(lines, can) {
  const [PAINT, LIGHT] = CANS[can % CANS.length], seedText = lines.join(' ');
  const c = document.createElement('canvas'); c.width = W * K; c.height = H * K;
  const x = c.getContext('2d', { willReadFrequently: true }); x.scale(K, K); x.lineJoin = x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  let s = 7; for (const ch of seedText) s = (s * 31 + ch.charCodeAt(0)) >>> 0; // same line, same drips
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const font = z => `400 ${z}px Knewave`, step = (H - TOP - BOT) / lines.length;
  // each line is as big as it can be
  const rows = lines.map((t, i) => { x.font = font(1); const m = x.measureText(t), z = Math.min((W - .75) / m.width, step * 1.02); return { t, z, y: TOP + step * (i + .5) + z * .27, w: m.width * z }; });
  const each = fn => rows.forEach(r => { x.save(); x.translate(W / 2, r.y); x.rotate(-.035); x.font = font(r.z); fn(r); x.restore(); });
  // overspray, black undercoat, then the colour
  each(r => { x.fillStyle = PAINT; for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, d = rnd() ** 2; x.globalAlpha = .5 * (1 - d); x.beginPath(); x.arc((rnd() - .5) * r.w * 1.04 + Math.cos(a) * d * .3, -r.z * .28 + (rnd() - .5) * r.z * .6 + Math.sin(a) * d * .35, .004 + rnd() * .011, 0, 7); x.fill(); } x.globalAlpha = 1; });
  each(r => { x.strokeStyle = '#0b0710'; x.lineWidth = .2; x.strokeText(r.t, .035, .05); });
  // drips run from wherever paint is thick
  const drips = [];
  each(r => { x.strokeStyle = PAINT; x.lineWidth = .02; x.strokeText(r.t, 0, 0); x.fillStyle = PAINT; x.fillText(r.t, 0, 0); });
  const top = x.getImageData(0, 0, c.width, c.height).data, wetAt = (X, Y) => { const i = ((Y * K | 0) * c.width + (X * K | 0)) * 4; return top[i] + top[i + 1] + top[i + 2] > 330 && top[i + 3] > 250; };
  rows.forEach(r => { let left = 2; for (let n = 0; n < 160 && left; n++) { const X = W / 2 + (rnd() - .5) * r.w * .92; let Y = r.y + .12; while (Y > r.y - r.z * .5 && !wetAt(X, Y)) Y -= .01; if (wetAt(X, Y) && wetAt(X, Y - .06) && drips.every(q => Math.abs(q[0] - X) > .35)) { drips.push([X, Y - .03, .1 + rnd() * .2]); left--; } } });
  for (const [X, Y, L] of drips) for (const [col, w, o] of [['#0b0710', .085, .02], [PAINT, .042, 0]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(X + o, Y + o); x.lineTo(X + o, Y + L); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(X + o, Y + L, w * .72, 0, 7); x.fill(); }
  // a lighter pass along the top edge, like a second can
  each(r => { x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, -r.z * .72, 0, -r.z * .12); g.addColorStop(0, LIGHT); g.addColorStop(1, LIGHT + '00'); x.fillStyle = g; x.fillText(r.t, 0, 0); x.globalCompositeOperation = 'source-over'; });
  return c;
}
