// "Break this page": a little ink figure with a yarn launcher walks along the bottom of the
// screen (and on top of headings and pictures). Click or tap to fire. Letters in the blast
// fall out of the page and pile up; pictures get holes. "Put it back" flies every letter home.
// Pages can listen for `wreck:hit` (detail: {x, y, r}) to react in their own canvases.

const css = `
.wk-ui{position:fixed;left:14px;bottom:14px;z-index:9000;display:flex;gap:8px;align-items:center;font:600 13px/1 system-ui,-apple-system,"Segoe UI",sans-serif}
.wk-ui button{appearance:none;border:0;cursor:pointer;font:inherit;padding:10px 14px;border-radius:999px;background:#151515;color:#fff;box-shadow:0 2px 0 rgba(0,0,0,.25),0 6px 18px rgba(0,0,0,.18);display:inline-flex;gap:7px;align-items:center}
.wk-ui button:hover{background:#2a2a2a}
.wk-ui button.wk-on{background:#d8402c}
.wk-ui button[hidden]{display:none}
.wk-ui .wk-count{background:rgba(20,20,20,.72);color:#fff;padding:8px 11px;border-radius:999px;font-weight:500;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.wk-ui .wk-count[hidden]{display:none}
.wk-gone{visibility:hidden}
html.wk-mode, html.wk-mode *{cursor:crosshair !important}
html.wk-mode .wk-ui, html.wk-mode .wk-ui *{cursor:pointer !important}
.wk-canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:8999}
@media (max-width:600px){.wk-ui{left:10px;bottom:10px}.wk-ui button{padding:9px 12px}}
`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function initWreck(opts = {}) {
  const root = opts.root || document.body;
  const inkCol = opts.ink || '#151515';
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ui = document.createElement('div'); ui.className = 'wk-ui'; ui.dataset.wreckSkip = '';
  ui.innerHTML = `<button type="button" class="wk-go" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="9.5" r="5.2" fill="currentColor"/><path d="M10.5 5.5l2-2M12 2l1 0M14 3.5l0 1M13.2 1.6l.8-.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>${innerWidth < 600 ? 'Break it' : 'Break this page'}</span></button><span class="wk-count" hidden></span><button type="button" class="wk-back" hidden>Put it back</button>`;
  if (opts.bottom != null) ui.style.bottom = opts.bottom + 'px';
  document.body.appendChild(ui);
  const goBtn = ui.querySelector('.wk-go'), backBtn = ui.querySelector('.wk-back'), countEl = ui.querySelector('.wk-count');

  const cv = document.createElement('canvas'); cv.className = 'wk-canvas'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
  resize(); addEventListener('resize', resize);

  let on = false, running = false;
  const letters = [], bits = [], shots = [], frags = [];
  const holed = new Set();
  let knocked = 0;
  const isTouch = matchMedia('(pointer:coarse)').matches;

  // ---------- the figure
  const fig = { x: W * 0.5, y: -60, vx: 0, vy: 0, face: 1, walk: 0, ground: false, aimX: W * 0.6, aimY: H * 0.4, recoil: 0 };
  const keys = {};
  addEventListener('keydown', (e) => {
    if (!on) return;
    const k = e.key.toLowerCase();
    if (['a', 'd', 'w', 'arrowleft', 'arrowright'].includes(k)) { keys[k] = true; if (k.startsWith('arrow')) e.preventDefault(); }
    if (k === 'w' && fig.ground) { fig.vy = -820; fig.ground = false; }
    if (k === 'escape') setMode(false);
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  function platforms() {
    const out = [];
    const els = root.querySelectorAll('h1,h2,h3,img,figure,.wreck-platform');
    for (const el of els) {
      if (el.closest('[data-wreck-skip]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 30 || r.bottom < 0 || r.top > H) continue;
      out.push(r);
    }
    return out;
  }

  // ---------- text nodes
  let textNodes = null;
  function collectText() {
    textNodes = [];
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest('script,style,noscript,[data-wreck-skip],.wk-gone,svg,canvas,textarea')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    while (tw.nextNode()) textNodes.push(tw.currentNode);
  }

  const range = document.createRange();
  function blastText(x, y, R) {
    if (!textNodes) collectText();
    const hits = new Map();
    for (const n of textNodes) {
      if (!n.isConnected) continue;
      range.selectNodeContents(n);
      const rr = range.getBoundingClientRect();
      if (rr.right < x - R || rr.left > x + R || rr.bottom < y - R || rr.top > y + R || rr.width === 0) continue;
      const s = n.nodeValue;
      for (let i = 0; i < s.length; i++) {
        if (/\s/.test(s[i])) continue;
        range.setStart(n, i); range.setEnd(n, i + 1);
        const r = range.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = cx - x, dy = cy - y;
        if (dx * dx + dy * dy > R * R || r.width === 0) continue;
        if (!hits.has(n)) hits.set(n, []);
        hits.get(n).push({ i, r, ch: s[i] });
      }
    }
    let count = 0;
    for (const [n, list] of hits) {
      const p = n.parentElement, cs = getComputedStyle(p);
      if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const color = cs.color;
      list.sort((a, b) => b.i - a.i);
      for (const h of list) {
        // split out the character and hide it in place, so the layout doesn't move
        const after = n.splitText(h.i);
        after.splitText(1);
        const span = document.createElement('span'); span.className = 'wk-gone';
        after.parentNode.insertBefore(span, after); span.appendChild(after);
        const cx = h.r.left + h.r.width / 2, cy = h.r.top + h.r.height / 2;
        const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy) || 1;
        const pow = 500 + Math.random() * 700 * (1 - d / R);
        letters.push({
          span, ch: h.ch, font, color, w: h.r.width, h: h.r.height,
          x: cx, y: cy, vx: (dx / d) * pow + (Math.random() - 0.5) * 200, vy: (dy / d) * pow - 420 - Math.random() * 300,
          a: 0, va: (Math.random() - 0.5) * 22, rest: false, home: null,
        });
        count++;
      }
    }
    if (count) { textNodes = null; knocked += count; }
    return count;
  }

  function blastImages(x, y, R) {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      if (el === cv || el.closest('[data-wreck-skip]')) continue;
      const hole = el.matches('img,video,.wreck-hole') ? el : null;
      if (!hole) continue;
      const r = hole.getBoundingClientRect();
      const lx = x - r.left, ly = y - r.top;
      const list = hole.__wkHoles || (hole.__wkHoles = []);
      if (list.length > 40) list.shift();
      const rr = R * (0.75 + Math.random() * 0.3);
      list.push([lx, ly, rr]);
      applyMask(hole);
      holed.add(hole);
      if (hole.tagName === 'IMG' && hole.complete && hole.naturalWidth) {
        const sx = hole.naturalWidth / r.width, sy = hole.naturalHeight / r.height;
        for (let k = 0; k < 12; k++) {
          const a = Math.random() * Math.PI * 2, d = Math.random() * rr * 0.8;
          const fw = 8 + Math.random() * 18, fh = 8 + Math.random() * 18;
          const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
          frags.push({ img: hole, sx: (fx - r.left) * sx, sy: (fy - r.top) * sy, sw: fw * sx, sh: fh * sy, w: fw, h: fh,
            x: fx, y: fy, vx: Math.cos(a) * (300 + Math.random() * 600), vy: Math.sin(a) * 500 - 500, a: 0, va: (Math.random() - 0.5) * 20, life: 3 + Math.random() * 2 });
        }
      }
      break;
    }
  }
  function applyMask(el) {
    const layers = el.__wkHoles.map(([lx, ly, r]) => {
      // a ragged edge: two offset circles
      return `radial-gradient(circle ${r}px at ${lx}px ${ly}px, transparent 0 ${r - 2}px, #000 ${r}px)`;
    }).join(',');
    el.style.webkitMaskImage = layers; el.style.maskImage = layers;
    el.style.webkitMaskComposite = el.__wkHoles.map(() => 'source-in').join(',');
    el.style.maskComposite = 'intersect';
  }

  function explode(x, y) {
    const R = isTouch ? 38 : 48;
    blastText(x, y, R);
    blastImages(x, y, R);
    // kick resting letters
    for (const L of letters) {
      const dx = L.x - x, dy = L.y - y, d = Math.hypot(dx, dy);
      if (d < R * 2.2 && !L.home) { L.rest = false; L.vx += (dx / (d || 1)) * 700; L.vy += -500 - Math.random() * 300; L.va += (Math.random() - 0.5) * 20; }
    }
    for (let k = 0; k < 26; k++) {
      const a = Math.random() * Math.PI * 2, sp = 150 + Math.random() * 650;
      bits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200, life: 0.5 + Math.random() * 0.6, max: 1.1, kind: k % 3, r: 2 + Math.random() * 4 });
    }
    for (let k = 0; k < 8; k++) bits.push({ x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 60, life: 0.9, max: 0.9, kind: 3, r: 14 + Math.random() * 16 });
    flash = 1; flashX = x; flashY = y;
    dispatchEvent(new CustomEvent('wreck:hit', { detail: { x, y, r: R } }));
    updateCount();
  }
  let flash = 0, flashX = 0, flashY = 0;

  function updateCount() {
    countEl.hidden = !knocked;
    countEl.textContent = knocked === 1 ? '1 letter off' : `${knocked.toLocaleString('en-IN')} letters off`;
    backBtn.hidden = !(knocked || holed.size);
  }

  function fire(tx, ty) {
    const gx = fig.x + fig.face * 4, gy = fig.y - 30;
    const dx = tx - gx, dy = ty - gy, d = Math.hypot(dx, dy) || 1;
    const T = Math.max(0.12, d / 1500);
    shots.push({ x: gx, y: gy, sx: gx, sy: gy, tx, ty, t: 0, T, arc: Math.min(120, d * 0.15) });
    fig.recoil = 1; fig.face = dx >= 0 ? 1 : -1;
  }

  // ---------- input
  const onDown = (e) => {
    if (!on || e.target.closest('.wk-ui')) return;
    e.preventDefault(); e.stopPropagation();
    fig.aimX = e.clientX; fig.aimY = e.clientY;
    if (isTouch && Math.abs(e.clientX - fig.x) > W * 0.3) fig.target = e.clientX;
    fire(e.clientX, e.clientY);
  };
  const block = (e) => { if (on && !e.target.closest('.wk-ui')) { e.preventDefault(); e.stopPropagation(); } };
  addEventListener('pointerdown', onDown, true);
  addEventListener('click', block, true);
  addEventListener('mousedown', block, true);
  addEventListener('pointermove', (e) => { if (on) { fig.aimX = e.clientX; fig.aimY = e.clientY; } }, true);

  function setMode(v) {
    on = v;
    document.documentElement.classList.toggle('wk-mode', on);
    goBtn.classList.toggle('wk-on', on);
    goBtn.setAttribute('aria-pressed', on);
    goBtn.querySelector('span').textContent = on ? (isTouch ? 'Tap to fire · stop' : 'Click to fire · A D W · stop') : (innerWidth < 600 ? 'Break it' : 'Break this page');
    if (on) { fig.x = Math.min(W - 60, Math.max(60, W * 0.5)); fig.y = -40; fig.vy = 0; fig.vx = 0; }
    dispatchEvent(new CustomEvent('wreck:mode', { detail: { on } }));
    start();
  }
  goBtn.addEventListener('click', () => setMode(!on));
  backBtn.addEventListener('click', () => {
    for (const L of letters) if (!L.home) { L.home = { t: -Math.random() * 0.35, x0: L.x, y0: L.y, a0: L.a }; }
    for (const el of holed) { el.style.webkitMaskImage = el.style.maskImage = ''; el.__wkHoles = []; }
    holed.clear(); frags.length = 0;
    start();
  });

  // ---------- loop
  let last = 0;
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // figure
    if (on) {
      const left = keys.a || keys.arrowleft, right = keys.d || keys.arrowright;
      let want = (right ? 1 : 0) - (left ? 1 : 0);
      if (fig.target != null) { const d = fig.target - fig.x; if (Math.abs(d) < 8) fig.target = null; else want = Math.sign(d); }
      fig.vx += (want * 330 - fig.vx) * Math.min(1, dt * 12);
      if (want) fig.face = want;
      fig.vy += 2200 * dt;
      const prevY = fig.y;
      fig.x = Math.max(14, Math.min(W - 14, fig.x + fig.vx * dt));
      fig.y += fig.vy * dt;
      fig.ground = false;
      const floor = H - 6;
      if (fig.y >= floor) { fig.y = floor; fig.vy = 0; fig.ground = true; }
      if (fig.vy >= 0) {
        for (const r of platforms()) {
          if (fig.x > r.left && fig.x < r.right && prevY <= r.top + 1 && fig.y >= r.top) { fig.y = r.top; fig.vy = 0; fig.ground = true; break; }
        }
      }
      if (fig.ground && Math.abs(fig.vx) > 20) fig.walk += dt * Math.abs(fig.vx) * 0.05;
      fig.recoil = Math.max(0, fig.recoil - dt * 6);
      drawFigure();
    }

    // shots
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt;
      const k = Math.min(1, s.t / s.T);
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k - Math.sin(k * Math.PI) * s.arc;
      ctx.fillStyle = '#d8402c'; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a1d12'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0.4, 2.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x - 4, s.y - 3); ctx.quadraticCurveTo(s.x, s.y + 2, s.x + 5, s.y - 1); ctx.stroke();
      // trailing thread
      ctx.strokeStyle = 'rgba(216,64,44,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(s.sx, s.sy);
      ctx.quadraticCurveTo((s.sx + s.x) / 2, Math.min(s.sy, s.y) - s.arc * 0.4, s.x, s.y); ctx.stroke();
      if (k >= 1) { shots.splice(i, 1); explode(s.tx, s.ty); }
    }

    if (flash > 0) {
      const g = ctx.createRadialGradient(flashX, flashY, 0, flashX, flashY, 90);
      g.addColorStop(0, `rgba(255,236,170,${0.85 * flash})`); g.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(flashX, flashY, 90, 0, 7); ctx.fill();
      flash = Math.max(0, flash - dt * 6);
    }

    // debris
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.life -= dt;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      const t = b.life / b.max;
      if (b.kind === 3) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 30;
        ctx.fillStyle = `rgba(90,85,80,${0.22 * t})`; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      } else {
        b.vy += 1600 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        ctx.fillStyle = b.kind === 0 ? `rgba(255,170,60,${t})` : b.kind === 1 ? `rgba(216,64,44,${t})` : `rgba(30,30,30,${t})`;
        ctx.fillRect(b.x, b.y, b.r, b.r * 0.6);
      }
    }

    // picture fragments
    for (let i = frags.length - 1; i >= 0; i--) {
      const f = frags[i]; f.life -= dt;
      if (f.life <= 0) { frags.splice(i, 1); continue; }
      f.vy += 2000 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt;
      if (f.y > H - f.h / 2) { f.y = H - f.h / 2; f.vy *= -0.3; f.vx *= 0.7; f.va *= 0.6; }
      ctx.save(); ctx.globalAlpha = Math.min(1, f.life); ctx.translate(f.x, f.y); ctx.rotate(f.a);
      try { ctx.drawImage(f.img, f.sx, f.sy, f.sw, f.sh, -f.w / 2, -f.h / 2, f.w, f.h); } catch (e) {}
      ctx.restore();
    }

    // letters
    const colW = 6, cols = Math.ceil(W / colW) + 1;
    const height = new Float32Array(cols);
    for (const L of letters) if (L.rest && !L.home) {
      const c0 = Math.max(0, Math.floor((L.x - L.w / 2) / colW)), c1 = Math.min(cols - 1, Math.floor((L.x + L.w / 2) / colW));
      for (let c = c0; c <= c1; c++) height[c] = Math.max(height[c], H - (L.y - L.h * 0.42));
    }
    let busy = false;
    for (let i = letters.length - 1; i >= 0; i--) {
      const L = letters[i];
      if (L.home) {
        busy = true;
        L.home.t += dt;
        const k = Math.max(0, Math.min(1, L.home.t / 0.8)), e = ease(k);
        const r = L.span.isConnected ? L.span.getBoundingClientRect() : null;
        const hx = r ? r.left + r.width / 2 : L.home.x0, hy = r ? r.top + r.height / 2 : L.home.y0;
        L.x = L.home.x0 + (hx - L.home.x0) * e; L.y = L.home.y0 + (hy - L.home.y0) * e - Math.sin(e * Math.PI) * 80; L.a = L.home.a0 * (1 - e);
        if (k >= 1) {
          if (L.span.isConnected) { const p = L.span.parentNode; while (L.span.firstChild) p.insertBefore(L.span.firstChild, L.span); p.removeChild(L.span); p.normalize(); }
          letters.splice(i, 1); textNodes = null; continue;
        }
      } else if (!L.rest) {
        busy = true;
        L.vy += 2200 * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.a += L.va * dt;
        if (L.x < L.w / 2) { L.x = L.w / 2; L.vx *= -0.5; }
        if (L.x > W - L.w / 2) { L.x = W - L.w / 2; L.vx *= -0.5; }
        const c = Math.max(0, Math.min(cols - 1, Math.floor(L.x / colW)));
        const fl = H - height[c] - L.h * 0.42;
        if (L.y > fl && L.vy > 0) {
          L.y = fl;
          if (L.vy < 260) { L.rest = true; L.vx = 0; L.vy = 0; L.va = 0; }
          else { L.vy *= -0.32; L.vx *= 0.6; L.va *= 0.5; }
        }
      }
      ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.a);
      ctx.font = L.font; ctx.fillStyle = L.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(L.ch, 0, 0); ctx.restore();
    }
    if (!letters.length && !holed.size) knocked = 0;
    updateCount();

    if (on || busy || shots.length || bits.length || frags.length || flash > 0 || letters.length) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  function drawFigure() {
    const { x, y, face } = fig;
    const s = 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const ink = typeof inkCol === 'function' ? inkCol() : inkCol;
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const air = !fig.ground;
    const sw = air ? 0.5 : Math.sin(fig.walk * 6) * (Math.abs(fig.vx) > 20 ? 0.55 : 0);
    // legs
    const hip = [0, -16];
    ctx.beginPath();
    ctx.moveTo(hip[0], hip[1]); ctx.lineTo(Math.sin(sw) * 9, -1 - (air ? 4 : 0));
    ctx.moveTo(hip[0], hip[1]); ctx.lineTo(-Math.sin(sw) * 9, -1);
    // body
    ctx.moveTo(0, -16); ctx.lineTo(0, -32);
    ctx.stroke();
    // head
    ctx.beginPath(); ctx.arc(0, -39, 6, 0, 7); ctx.fill();
    // scarf
    ctx.strokeStyle = '#d8402c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-1, -32);
    const t = performance.now() / 120;
    ctx.quadraticCurveTo(-face * 8, -32 + Math.sin(t) * 2, -face * 15, -29 + Math.sin(t + 1) * 3); ctx.stroke();
    // arm + launcher aimed at the cursor
    const ax = fig.aimX - x, ay = fig.aimY - (y - 28);
    const ang = Math.atan2(ay, ax);
    ctx.save(); ctx.translate(0, -28); ctx.rotate(ang);
    const rc = -fig.recoil * 5;
    ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9 + rc, 0); ctx.stroke();
    ctx.fillStyle = ink; ctx.fillRect(4 + rc, -4, 20, 8);
    ctx.fillStyle = '#d8402c'; ctx.fillRect(20 + rc, -5, 5, 10);
    ctx.restore();
    ctx.restore();
  }

  return { setMode, get on() { return on; } };
}
