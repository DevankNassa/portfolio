// Draws a red-and-navy Persian rug (Heriz/Tabriz style) on a canvas.
// Four-way mirrored field, lobed central medallion with an ivory centre for the name,
// ivory corner spandrels, a navy rosette border, then knot noise and abrash.

const C = {
  madder: '#8f2420', madderDk: '#6c1716', navy: '#1c2544', ink: '#12141f',
  ivory: '#eadcbc', ivoryDk: '#cdb98f', gold: '#c39443', sky: '#7c95b9', green: '#46604e', rose: '#c0574a',
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function rosette(ctx, x, y, r, petals, cA, cB, cC) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = cA; ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, r * 0.07);
  for (let i = 0; i < petals; i++) {
    ctx.rotate((Math.PI * 2) / petals);
    ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.48, r * 0.26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  for (let i = 0; i < petals; i++) {
    ctx.rotate((Math.PI * 2) / petals);
    ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.46, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = cB;
  for (let i = 0; i < petals; i++) {
    ctx.rotate((Math.PI * 2) / petals);
    ctx.beginPath(); ctx.ellipse(r * 0.5, 0, r * 0.22, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = cC; ctx.beginPath(); ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cA; ctx.beginPath(); ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function palmette(ctx, x, y, r, rot, cA, cB) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = cA;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.5);
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * (1.15 + (i / 6) * 0.7);
    const rr = r * (i % 2 ? 0.75 : 1);
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + r * 0.2);
  }
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, r * 0.07); ctx.stroke();
  ctx.fillStyle = cB;
  ctx.beginPath(); ctx.ellipse(0, -r * 0.2, r * 0.22, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.ink; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * r * 0.32, -r * 0.62, r * 0.07, 0, 7); ctx.fill(); }
  ctx.restore();
}

function leaf(ctx, x, y, len, rot, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, len * 0.05); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(len * 0.1, 0); ctx.lineTo(len * 0.85, 0); ctx.stroke(); ctx.restore();
}

function scroll(ctx, x, y, r, rot, col, w) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t < 1; t += 0.02) {
    const a = t * Math.PI * 3.2, rr = r * (1 - t * 0.85);
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke(); ctx.restore();
}

// A lobed lozenge: diamond with scalloped edge.
function lozenge(ctx, rx, ry, lobes, depth) {
  ctx.beginPath();
  const N = 720;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const d = 1 / (Math.pow(Math.abs(c) / rx, 1.35) + Math.pow(Math.abs(s) / ry, 1.35)) ** (1 / 1.35);
    const r = d * (1 + depth * Math.abs(Math.sin(a * lobes * 0.5)) - depth * 0.5);
    i ? ctx.lineTo(c * r, s * r) : ctx.moveTo(c * r, s * r);
  }
  ctx.closePath();
}

export function drawRug(W, H, opts = {}) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const R = rng(opts.seed || 7);
  const S = Math.min(W, H);
  const outer = S * 0.035, main = S * 0.085, inner = S * 0.03;
  const B = outer + main + inner;

  // ---- base
  ctx.fillStyle = C.navy; ctx.fillRect(0, 0, W, H);

  // ---- outer guard: madder with ivory dots and a reciprocal sawtooth
  ctx.fillStyle = C.madderDk; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.ink; ctx.fillRect(outer * 0.12, outer * 0.12, W - outer * 0.24, H - outer * 0.24);
  ctx.fillStyle = C.madder; ctx.fillRect(outer * 0.22, outer * 0.22, W - outer * 0.44, H - outer * 0.44);
  const dot = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const step = outer * 0.9;
  for (let x = outer; x < W - outer * 0.5; x += step) { dot(x, outer * 0.6, outer * 0.16, C.ivory); dot(x, H - outer * 0.6, outer * 0.16, C.ivory); }
  for (let y = outer; y < H - outer * 0.5; y += step) { dot(outer * 0.6, y, outer * 0.16, C.ivory); dot(W - outer * 0.6, y, outer * 0.16, C.ivory); }

  // ---- main border
  const bx = outer, by = outer, bw = W - outer * 2, bh = H - outer * 2;
  ctx.fillStyle = C.ink; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = C.navy; ctx.fillRect(bx + 3, by + 3, bw - 6, bh - 6);
  // vine along each side, mid-line of the band
  const mid = outer + main / 2;
  const side = (len, fn) => {
    const n = Math.max(3, Math.round(len / (main * 1.25)));
    const st = len / n;
    // vine
    ctx.strokeStyle = C.gold; ctx.lineWidth = main * 0.035; ctx.beginPath();
    for (let t = 0; t <= len; t += 4) {
      const [px, py] = fn(t, Math.sin((t / st) * Math.PI) * main * 0.22);
      t ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) * st;
      const [px, py] = fn(t, 0);
      const big = k % 2 === 0;
      if (big) rosette(ctx, px, py, main * 0.3, 8, C.madder, C.ivory, C.gold);
      else { palmette(ctx, px - main * 0.18, py, main * 0.2, -1.2, C.ivory, C.madder); palmette(ctx, px + main * 0.18, py, main * 0.2, 1.2, C.ivory, C.madder); rosette(ctx, px, py, main * 0.13, 6, C.sky, C.ivory, C.madder); }
      const [lx1, ly1] = fn(t - st * 0.5, Math.sin(-0.5 * Math.PI) * main * 0.22);
      leaf(ctx, lx1, ly1, main * 0.26, R() * 6, C.green);
    }
  };
  side(W - mid * 2, (t, o) => [mid + t, mid + o]);
  side(W - mid * 2, (t, o) => [mid + t, H - mid - o]);
  side(H - mid * 2, (t, o) => [mid + o, mid + t]);
  side(H - mid * 2, (t, o) => [W - mid - o, mid + t]);
  [[mid, mid], [W - mid, mid], [mid, H - mid], [W - mid, H - mid]].forEach(([x, y]) =>
    rosette(ctx, x, y, main * 0.42, 8, C.ivory, C.madder, C.gold));

  // ---- inner guard
  const ix = outer + main, iy = outer + main;
  ctx.fillStyle = C.ivory; ctx.fillRect(ix, iy, W - ix * 2, H - iy * 2);
  ctx.fillStyle = C.madderDk; ctx.fillRect(ix + inner * 0.18, iy + inner * 0.18, W - ix * 2 - inner * 0.36, H - iy * 2 - inner * 0.36);
  for (let x = ix + inner; x < W - ix - inner * 0.5; x += inner * 1.2) {
    rosette(ctx, x, iy + inner / 2, inner * 0.34, 4, C.ivory, C.gold, C.navy);
    rosette(ctx, x, H - iy - inner / 2, inner * 0.34, 4, C.ivory, C.gold, C.navy);
  }
  for (let y = iy + inner; y < H - iy - inner * 0.5; y += inner * 1.2) {
    rosette(ctx, ix + inner / 2, y, inner * 0.34, 4, C.ivory, C.gold, C.navy);
    rosette(ctx, W - ix - inner / 2, y, inner * 0.34, 4, C.ivory, C.gold, C.navy);
  }

  // ---- field (mirrored four ways)
  const fx = B, fy = B, fw = W - B * 2, fh = H - B * 2;
  ctx.fillStyle = C.ink; ctx.fillRect(fx - 2, fy - 2, fw + 4, fh + 4);
  ctx.fillStyle = C.madder; ctx.fillRect(fx, fy, fw, fh);
  const cx = W / 2, cy = H / 2, qw = fw / 2, qh = fh / 2;
  const medRx = qw * (W > H ? 0.6 : 0.86), medRy = qh * (W > H ? 0.86 : 0.6);

  const quadrant = (qctx) => {
    const r2 = rng(opts.seed || 7);
    const g = S * 0.045;
    // 1. a scrolling vine network
    qctx.lineCap = 'round';
    for (let v = 0; v < 26; v++) {
      let x = r2() * qw, y = r2() * qh, a = r2() * 6.3;
      qctx.strokeStyle = v % 3 ? C.navy : C.gold; qctx.lineWidth = g * 0.05;
      qctx.beginPath(); qctx.moveTo(x, y);
      for (let k = 0; k < 40; k++) {
        a += Math.sin(k * 0.45 + v) * 0.32; x += Math.cos(a) * g * 0.28; y += Math.sin(a) * g * 0.28;
        qctx.lineTo(x, y);
      }
      qctx.stroke();
      for (let k = 0; k < 5; k++) leaf(qctx, x - Math.cos(a) * k * g * 0.9, y - Math.sin(a) * k * g * 0.9, g * 0.28, a + (k % 2 ? 1 : -1), k % 2 ? C.green : C.navy);
    }
    // 2. motifs on a staggered grid
    let row = 0;
    for (let y = g * 0.4; y < qh; y += g * 0.95, row++) {
      for (let x = (row % 2) * g * 0.55; x < qw; x += g * 1.1) {
        const jx = x + (r2() - 0.5) * g * 0.3, jy = y + (r2() - 0.5) * g * 0.3;
        const k = r2();
        if (k < 0.3) rosette(qctx, jx, jy, g * (0.26 + r2() * 0.08), 8, k < 0.15 ? C.navy : C.ivory, C.rose, C.gold);
        else if (k < 0.52) palmette(qctx, jx, jy, g * 0.3, r2() * 6.3, C.ivory, C.navy);
        else if (k < 0.66) palmette(qctx, jx, jy, g * 0.26, r2() * 6.3, C.sky, C.ivory);
        else if (k < 0.8) scroll(qctx, jx, jy, g * 0.22, r2() * 6.3, C.ink, g * 0.04);
        else rosette(qctx, jx, jy, g * 0.18, 6, C.gold, C.ivory, C.madder);
      }
    }
    // 3. tiny fillers
    for (let i = 0; i < (qw * qh) / (g * g) * 2.2; i++) {
      const x = r2() * qw, y = r2() * qh, k = r2();
      qctx.fillStyle = k < 0.4 ? C.ivory : k < 0.7 ? C.ink : C.gold;
      qctx.beginPath(); qctx.arc(x, y, g * (0.035 + r2() * 0.03), 0, 7); qctx.fill();
    }
    // corner spandrel: ivory quarter-lozenge in the far corner
    qctx.save(); qctx.translate(qw, qh);
    qctx.fillStyle = C.ink; lozenge(qctx, qw * 0.5 + 6, qh * 0.46 + 6, 10, 0.09); qctx.fill();
    qctx.fillStyle = C.navy; lozenge(qctx, qw * 0.5, qh * 0.46, 10, 0.09); qctx.fill();
    qctx.fillStyle = C.ivory; lozenge(qctx, qw * 0.47, qh * 0.43, 10, 0.09); qctx.fill();
    qctx.strokeStyle = C.madder; qctx.lineWidth = S * 0.004; lozenge(qctx, qw * 0.4, qh * 0.36, 10, 0.09); qctx.stroke();
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + r2() * Math.PI * 0.5, d = r2() * Math.min(qw, qh) * 0.36 + g * 0.4;
      const px = Math.cos(a) * d * (qw / Math.min(qw, qh)) * 0.95, py = Math.sin(a) * d * (qh / Math.min(qw, qh)) * 0.85;
      if (i % 3 === 0) rosette(qctx, px, py, g * 0.24, 8, C.madder, C.ivory, C.navy);
      else if (i % 3 === 1) leaf(qctx, px, py, g * 0.36, r2() * 6.3, C.navy);
      else palmette(qctx, px, py, g * 0.24, r2() * 6.3, C.sky, C.navy);
    }
    qctx.restore();
  };
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    ctx.save();
    ctx.beginPath(); ctx.rect(cx + (sx < 0 ? -qw : 0), cy + (sy < 0 ? -qh : 0), qw, qh); ctx.clip();
    ctx.translate(cx, cy); ctx.scale(sx, sy);
    quadrant(ctx);
    ctx.restore();
  }

  // ---- medallion
  ctx.save(); ctx.translate(cx, cy);
  const longX = W > H;
  // pendants on the long axis
  for (const s of [-1, 1]) {
    ctx.save();
    longX ? ctx.translate(s * (medRx + S * 0.07), 0) : ctx.translate(0, s * (medRy + S * 0.07));
    ctx.fillStyle = C.ink; lozenge(ctx, S * 0.075, S * 0.075, 8, 0.12); ctx.fill();
    ctx.fillStyle = C.ivory; lozenge(ctx, S * 0.065, S * 0.065, 8, 0.12); ctx.fill();
    rosette(ctx, 0, 0, S * 0.04, 8, C.madder, C.navy, C.gold);
    ctx.restore();
  }
  ctx.fillStyle = C.ink; lozenge(ctx, medRx + 8, medRy + 8, 20, 0.07); ctx.fill();
  ctx.fillStyle = C.navy; lozenge(ctx, medRx, medRy, 20, 0.07); ctx.fill();
  // navy ring florals
  const rr = rng(11);
  for (let i = 0; i < 90; i++) {
    const a = rr() * Math.PI * 2, t = 0.72 + rr() * 0.2;
    const px = Math.cos(a) * medRx * t * 0.9, py = Math.sin(a) * medRy * t * 0.9;
    if (i % 3 === 0) rosette(ctx, px, py, S * 0.017, 6, C.ivory, C.madder, C.gold);
    else if (i % 3 === 1) leaf(ctx, px, py, S * 0.03, a, C.sky);
    else palmette(ctx, px, py, S * 0.018, a + Math.PI / 2, C.madder, C.ivory);
  }
  ctx.fillStyle = C.ink; lozenge(ctx, medRx * 0.7, medRy * 0.7, 16, 0.08); ctx.fill();
  ctx.fillStyle = C.madder; lozenge(ctx, medRx * 0.68, medRy * 0.68, 16, 0.08); ctx.fill();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a);
    const d = 1 / (Math.pow(Math.abs(c) / (medRx * 0.6), 1.35) + Math.pow(Math.abs(s2) / (medRy * 0.6), 1.35)) ** (1 / 1.35);
    i % 2 ? rosette(ctx, c * d, s2 * d, S * 0.012, 6, C.ivory, C.gold, C.navy) : leaf(ctx, c * d, s2 * d, S * 0.02, a + 1.57, C.sky);
  }
  ctx.fillStyle = C.gold; lozenge(ctx, medRx * 0.55, medRy * 0.55, 16, 0.08); ctx.fill();
  ctx.fillStyle = C.ivory; lozenge(ctx, medRx * 0.535, medRy * 0.535, 16, 0.08); ctx.fill();

  // name in the ivory centre
  if (opts.title) {
    const tw = Math.min(medRx, medRy) * 0.95;
    let fs = tw * 0.36;
    ctx.font = `${fs}px ${opts.titleFont || 'serif'}`;
    while (ctx.measureText(opts.title[0]).width > medRx * 0.92 && fs > 10) { fs -= 2; ctx.font = `${fs}px ${opts.titleFont || 'serif'}`; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.madder;
    ctx.fillText(opts.title[0], 0, -fs * 0.18);
    ctx.font = `${fs * 0.26}px ${opts.subFont || 'serif'}`;
    ctx.fillStyle = C.navy;
    ctx.fillText(opts.title[1], 0, fs * 0.52);
    // small rosettes as a weaver's line
    
  }
  ctx.restore();

  // ---- knots, abrash, wear
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  const nr = rng(3);
  const band = new Float32Array(H);
  let v = 0;
  for (let y = 0; y < H; y++) { if (y % 18 === 0) v = v * 0.7 + (nr() - 0.5) * 0.09; band[y] = v; }
  const knot = Math.max(3, Math.round(S / 380));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const kx = (x % knot) / knot, ky = (y % knot) / knot;
      const bump = 1 - 0.09 * ((kx - 0.5) ** 2 + (ky - 0.5) ** 2) * 4;
      const n = 1 + band[y] + (nr() - 0.5) * 0.08;
      const m = bump * n;
      d[i] = Math.min(255, d[i] * m); d[i + 1] = Math.min(255, d[i + 1] * m); d[i + 2] = Math.min(255, d[i + 2] * m);
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// The back of a knotted rug: the same pattern, flatter and lighter, with weft lines.
export function drawBacking(front) {
  const W = front.width, H = front.height;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#d9cbb0'; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.55; ctx.drawImage(front, 0, 0);
  ctx.globalAlpha = 0.18; ctx.fillStyle = '#efe4cf';
  for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  ctx.globalAlpha = 1;
  return cv;
}

// Wood floor: oak planks with grain, staggered joints.
export function drawFloor(N = 2048) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const ctx = cv.getContext('2d');
  const r = rng(21);
  const rows = 8, ph = N / rows;
  const tones = ['#b5865a', '#a97a4f', '#bf9165', '#a3744a', '#b98a5d', '#ae8052'];
  for (let j = 0; j < rows; j++) {
    // planks whose lengths add up to exactly N, so the texture tiles
    const lens = []; let sum = 0;
    while (sum < N * 0.9) { const l = N * (0.3 + r() * 0.45); lens.push(l); sum += l; }
    let x = -r() * N;
    for (const l0 of lens) {
      const len = (l0 / sum) * N;
      const base = tones[(r() * tones.length) | 0];
      const seed = (r() * 1e9) | 0;
      for (const off of [0, N, 2 * N]) plank(x + off, len, base, seed, j);
      x += len;
    }
    ctx.fillStyle = 'rgba(40,22,10,.5)'; ctx.fillRect(0, j * ph, N, 2.5);
    ctx.fillStyle = 'rgba(255,235,200,.12)'; ctx.fillRect(0, j * ph + 2.5, N, 1.5);
  }
  return cv;
  function plank(x, len, base, seed, j) {
      if (x > N || x + len < 0) return;
      const r = rng(seed);
      ctx.fillStyle = base; ctx.fillRect(x, j * ph, len, ph);
      // grain
      ctx.save(); ctx.beginPath(); ctx.rect(x, j * ph, len, ph); ctx.clip();
      for (let g = 0; g < 34; g++) {
        const y0 = j * ph + r() * ph, amp = 1 + r() * 5, fr = 0.002 + r() * 0.01, ph0 = r() * 6;
        ctx.strokeStyle = r() < 0.5 ? 'rgba(80,45,20,.16)' : 'rgba(255,230,190,.10)';
        ctx.lineWidth = 0.6 + r() * 2.2;
        ctx.beginPath();
        for (let t = x; t <= x + len; t += 8) {
          const yy = y0 + Math.sin(t * fr + ph0) * amp + Math.sin(t * fr * 3.1) * amp * 0.3;
          t === x ? ctx.moveTo(t, yy) : ctx.lineTo(t, yy);
        }
        ctx.stroke();
      }
      if (r() < 0.25) { // knot
        const kx = x + r() * len, ky = j * ph + ph * (0.3 + r() * 0.4);
        for (let k = 6; k > 0; k--) { ctx.strokeStyle = 'rgba(70,40,18,.22)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(kx, ky, k * 5, k * 2.2, 0, 0, 7); ctx.stroke(); }
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(40,22,10,.55)'; ctx.fillRect(x, j * ph, 2, ph);
  }
}
