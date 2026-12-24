import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLYPHS } from './glyphs.js';
import { makeArt } from './art.js';
import { Steel, FINISHES } from './steel.js';
import { countVisit } from './counter.js';
import { mySignature } from './store.js';
import { stickerMaterial, plateMaterial } from './materials.js';
import { STICKERS, QR, VCARD, LINES } from './data.js';
import { spray, SPRAY } from './spray.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const W = 5.5, H = 8.5, D = .2, FACE = D / 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, outCubic = t => 1 - (1 - clamp(t, 0, 1)) ** 3;

$('save').href = URL.createObjectURL(new Blob([VCARD], { type: 'text/vcard' }));

// Share this exact card: the phone's own share sheet, or a copied link where there isn't one.
$('share').onclick = async () => {
  const url = 'https://www.devank.dev/card/' + location.hash, b = $('share');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ title: 'Devank Nassa’s card', url }); return; } catch (e) { if (e.name === 'AbortError') return; } // closed the sheet
  }
  let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch {
    const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove();
  }
  if (!ok) { prompt('Copy this link', url); return; }
  b.textContent = 'Copied'; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Share'; }, 2000);
};

start().catch(e => {
  console.error(e); root.className = 'nogl'; $('wait').remove(); $('plain').hidden = false;
  const li = (t, h) => { const l = document.createElement('li'), a = document.createElement('a'); a.href = h; a.textContent = t; l.append(a); $('plainlist').append(l); };
  li('Home page', '/'); li('devanknassa@gmail.com', 'mailto:devanknassa@gmail.com'); li('Save contact', $('save').href);
  STICKERS.forEach(s => li(s.name, s.link)); li('GitHub', 'https://github.com/DevankNassa'); li('LinkedIn', 'https://www.linkedin.com/in/devank-nassa');
});

async function start() {
  root.classList.add('intro');
  const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .92;
  await Promise.all(['400 40px Dela', '400 40px Marker', '400 40px Caprasimo', '400 40px Knewave', '400 40px Figtree', '600 40px Figtree'].map(f => document.fonts.load(f).catch(() => {})));

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  /* ---- studio: what the metal reflects ---- */
  {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 p; void main(){ float y=p.y*.5+.5; vec3 c=mix(vec3(.10,.012,.006),vec3(.42,.36,.33),smoothstep(.15,.95,y)); c+=vec3(.38,.05,.02)*smoothstep(.2,1.,-p.z); gl_FragColor=vec4(c,1.); }' })));
    const lamp = (x, y, z, w, h, r, g, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    lamp(-7, 7, 9, 5, 9, 9, 8.6, 8); lamp(9, 3, 7, 1.6, 12, 11, 10, 9); lamp(0, -9, 7, 12, 1.5, 4, 2.2, 1.4);
    lamp(-11, -1, 2, 2, 10, 3, 5, 9); lamp(3, 11, 1, 10, 3, 6, 6, 6.4); lamp(1.5, 2.5, 14, 1, 7, 3.2, 3.1, 3);
    const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromScene(s, .015).texture; g.dispose();
  }
  const key = new THREE.DirectionalLight(0xfff8f0, 1.3); key.position.set(-4, 7, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc4ff, 1); rim.position.set(8, 1, 3); scene.add(rim);

  /* ---- red paper sweep with the card's soft shadow on it ---- */
  const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShaderMaterial({
    uniforms: { sp: { value: new THREE.Vector2() }, ss: { value: new THREE.Vector2(1, 1) }, sa: { value: 0 }, dim: { value: 1 }, hi: { value: new THREE.Vector3(...FINISHES[0].wall[0]) }, lo: { value: new THREE.Vector3(...FINISHES[0].wall[1]) } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform vec2 sp,ss; uniform float sa,dim; uniform vec3 hi,lo;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ float l=exp(-dot((p-vec2(-1.5,2.5))*vec2(.075,.085),(p-vec2(-1.5,2.5))*vec2(.075,.085)));
        vec3 c=mix(lo,hi,l);
        vec2 q=abs(p-sp)-ss; float d=length(max(q,0.))+min(max(q.x,q.y),0.);
        c*=1.-sa*(.82*smoothstep(2.6,-1.6,d)); c*=dim; c+=(h(gl_FragCoord.xy)-.5)*.004; gl_FragColor=vec4(c,1.); }` }));
  back.position.z = -4.5; scene.add(back);

  /* ---- the plate ---- */
  const card = new THREE.Group(); scene.add(card);
  const steel = new Steel(renderer);
  const face = () => { const c = document.createElement('canvas'); c.width = 1100; c.height = 1700; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(200, 200); return x; };
  const fx = face(), bx = face();
  const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = maxAniso; return t; };
  const frontTex = tex(fx.canvas), backTex = tex(bx.canvas);
  const CUT = '#ff0000', PAINT = '#ffff00', BLACK = '#0000ff';
  const write = (x, s, px, py, size, font, color, align = 'left') => { x.font = `${font.w} ${size}px ${font.f}`; x.textAlign = align;
    x.lineJoin = 'round'; x.lineWidth = size * .42; x.strokeStyle = CUT; x.strokeText(s, px, py); // a dark groove keeps small text readable on busy finishes
    x.fillStyle = color; x.fillText(s, px, py); };
  const DELA = { w: 400, f: 'Dela' }, FIG = { w: 600, f: 'Figtree' };
  const clearFace = x => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.strokeStyle = CUT; x.lineWidth = .022; x.beginPath(); x.roundRect(.2, .2, W - .4, H - .4, .2); x.stroke(); };
  {
    clearFace(fx);
    write(fx, 'Product engineer', .42, 7.77, .272, DELA, PAINT); write(fx, 'Delhi, India', .42, 8.08, .23, FIG, PAINT);
    frontTex.needsUpdate = true;
    clearFace(bx);
    // small QR code, black on white enamel so a phone can read it off the screen; the sprayed line goes above it
    const q = 1.9, x0 = .72, y0 = 5.75, n = QR.length, u = q / n;
    bx.fillStyle = PAINT; bx.beginPath(); bx.roundRect(x0 - .22, y0 - .22, q + .44, q + .44, .12); bx.fill();
    bx.fillStyle = BLACK; QR.forEach((r, j) => [...r].forEach((v, i) => v === '1' && bx.fillRect(x0 + i * u - .002, y0 + j * u - .002, u + .004, u + .004)));
    write(bx, 'Devank Nassa', 3.05, 5.88, .25, DELA, PAINT); write(bx, 'Product engineer', 3.05, 6.2, .225, FIG, PAINT);
    write(bx, 'devanknassa', 3.05, 6.72, .27, FIG, PAINT); write(bx, '@gmail.com', 3.05, 7.03, .27, FIG, PAINT); write(bx, 'devank.dev', 3.05, 7.38, .225, FIG, PAINT);
    backTex.needsUpdate = true;
  }
  const round = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = (w, h, d, r, b, seg = 4) => { const g = new THREE.ExtrudeGeometry(round(w - 2 * b, h - 2 * b, Math.max(.001, r - b)), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: 14 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; };
  const plateMat = plateMaterial(steel, frontTex, backTex, W, H);
  const plate = new THREE.Mesh(slab(W, H, D, .32, .045), plateMat); card.add(plate);

  /* ---- my name, in white enamel letters with metal sides ---- */
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: 1, clearcoatRoughness: .05 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a24a, metalness: 1, roughness: .2 });
  const dimmable = [enamel, brass].map(m => [m, m.color.clone()]);
  {
    const em = 1.05, sc = document.createElement('canvas'), sx2 = sc.getContext('2d', { willReadFrequently: true }); sc.width = 512; sc.height = 256; sx2.scale(512 / W, 256 / 2.75); sx2.font = `${em}px Dela`;
    const line = (word, y) => {
      let x = -W / 2 + .42;
      for (const ch of word) {
        const sp = new THREE.ShapePath();
        for (const c of GLYPHS[ch].c) { const p = new THREE.Path(); for (const [o, ...a] of c) o === 'M' ? p.moveTo(...a) : o === 'L' ? p.lineTo(...a) : o === 'Q' ? p.quadraticCurveTo(...a) : p.bezierCurveTo(...a); sp.subPaths.push(p); }
        const g = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth: .1, bevelSize: .016, bevelThickness: .035, bevelSegments: 3, curveSegments: 10 });
        g.scale(em, em, 1); const m = new THREE.Mesh(g, [enamel, brass]); m.position.set(x, y, FACE - .01); card.add(m);
        for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * .11; sx2.globalAlpha = .075; sx2.fillText(ch, x + W / 2 + .05 + Math.cos(a) * q, H / 2 - y + .075 + Math.sin(a) * q); }
        x += GLYPHS[ch].w * em * .985;
      }
      return x;
    };
    const right = line('Devank', 3.04); line('Nassa', 2.12);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.75), new THREE.MeshBasicMaterial({ map: tex(sc), transparent: true, depthWrite: false })); sh.position.set(0, H / 2 - 1.375, FACE + .004); card.add(sh);
    if (right > W / 2 - .2) console.warn('name too wide', right);
  }

  /* ---- counter: how many people have opened this card ---- */
  const seg = document.createElement('canvas'); seg.width = 480; seg.height = 176; const segTex = tex(seg); segTex.colorSpace = THREE.SRGBColorSpace;
  let shown;
  const drawCount = n => { // null shows dashes: still asking, or no answer
    if (n === shown) return; shown = n;
    const x = seg.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#0a0302'; x.fillRect(0, 0, 480, 176);
    const S = [[14, 0, 40, 11], [54, 8, 11, 42], [54, 60, 11, 42], [14, 99, 40, 11], [3, 60, 11, 42], [3, 8, 11, 42], [14, 50, 40, 11]], on = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];
    (n === null ? '------' : String(n % 1e6).padStart(6, '0')).split('').forEach((d, i) => S.forEach((r, k) => { x.fillStyle = (d === '-' ? '6' : on[d]).includes(k) ? '#ff7a18' : '#260b04'; x.beginPath(); x.roundRect(14 + i * 76 + r[0], 10 + r[1], r[2], r[3], 5); x.fill(); }));
    x.fillStyle = '#ff9a4d'; x.font = '600 38px Figtree'; x.textAlign = 'center'; x.fillText('Visitors', 240, 162);
    segTex.needsUpdate = true;
  };
  drawCount(null);
  const lcd = new THREE.MeshBasicMaterial({ map: segTex }); lcd.color.setScalar(1.7); const lcdGlow = [lcd, lcd.color.clone()]; dimmable.push(lcdGlow);
  {
    const g = new THREE.Group(); g.position.set(1.52, -3.58, FACE + .05);
    const shell = new THREE.MeshPhysicalMaterial({ color: 0x1c1a1a, roughness: .5, metalness: .2 }); dimmable.push([shell, shell.color.clone()]);
    g.add(new THREE.Mesh(slab(1.86, .8, .16, .1, .03), shell));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .55), lcd); s.position.z = .082; g.add(s);
    for (const x of [-.84, .84]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 10), brass); b.scale.z = .5; b.position.set(x, 0, .08); g.add(b); }
    card.add(g);
  }
  // it waits one short of the total, then ticks over for you once the last sticker is on
  const tally = { n: null, isNew: false, t: 0, flash: 0 };
  const signed = mySignature(); if (signed) { $('sign').textContent = 'See your sticker'; $('sign').href = 'wall/?no=' + signed.no; }
  countVisit().then(v => { if (v && !signed) $('sign').innerHTML = `<span class="wide">You’re visitor No. ${v.no}. Leave your sticker</span><span class="slim">Leave your sticker</span>`; if (v) { tally.n = v.total; tally.isNew = v.isNew; $('visitors').textContent = v.total + ' people have opened this card.'; } });

  /* ---- the back is a wall: every flip or tap wipes the old line off and sprays the next one ---- */
  const wall = { i: clamp(parseInt(new URLSearchParams(location.search).get('say')) || 1, 1, LINES.length) - 1, next: null, sprayed: calm ? 1.2 : 0, wiped: 0, seen: false, tex: [] };
  const lineTex = i => { if (!wall.tex[i]) { const t = tex(spray(LINES[i], i)); t.colorSpace = THREE.SRGBColorSpace; wall.tex[i] = t; } return wall.tex[i]; };
  const paint = new THREE.MeshStandardMaterial({ map: lineTex(wall.i), transparent: true, roughness: .62, polygonOffset: true, polygonOffsetFactor: -1 }); dimmable.push([paint, paint.color.clone()]);
  const pw = { wet: { value: wall.sprayed }, wipe: { value: 0 }, rows: { value: LINES[wall.i].length } };
  paint.onBeforeCompile = s => { Object.assign(s.uniforms, pw); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float wet,wipe,rows; float ph(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float pn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
      float rowN=clamp((1.-vMapUv.y-${SPRAY.top.toFixed(4)})/${(1 - SPRAY.top - SPRAY.bot).toFixed(4)},0.,.9999)*rows; float when=(floor(rowN)+vMapUv.x)/rows;
      diffuseColor.a*=smoothstep(0.,.03,wet*1.03-when);
      // a rag dragged across: streaky, left to right
      if(wipe>0.){ float rag=vMapUv.x+(pn(vMapUv*vec2(3.,46.))-.5)*.34+(pn(vMapUv*vec2(9.,9.))-.5)*.12; diffuseColor.a*=smoothstep(-.03,.05,rag-(wipe*1.5-.25)); }`); };
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(SPRAY.w, SPRAY.h), paint); p.position.set(0, H / 2 - .24 - SPRAY.h / 2, -FACE - .006); p.rotation.y = Math.PI; card.add(p); }
  const tellLine = () => { $('line').textContent = LINES[wall.i].join(' '); };
  const swapLine = () => { wall.i = wall.next; wall.next = null; wall.wiped = 0; wall.sprayed = calm ? 1.2 : 0; paint.map = lineTex(wall.i); pw.rows.value = LINES[wall.i].length; tellLine(); };
  const nextLine = () => { if (wall.next !== null) return; wall.next = (wall.i + 1) % LINES.length; lineTex(wall.next); };
  const stepWall = (dt, facingBack, turnedAway) => {
    if (facingBack) wall.seen = true;
    if (wall.next !== null) { wall.wiped = calm || turnedAway ? 1 : Math.min(1, wall.wiped + dt / .5); if (wall.wiped >= 1) swapLine(); } // out of sight, just swap it
    else if (facingBack) wall.sprayed = Math.min(1.2, wall.sprayed + dt / 1.7);
    else if (turnedAway && wall.seen) { wall.seen = false; nextLine(); }
    pw.wet.value = wall.sprayed; pw.wipe.value = wall.wiped;
  };
  tellLine();

  /* ---- stickers ---- */
  const art = makeArt();
  const shadowOf = c => { // cheap blur: scale down, then let the GPU smooth it back up
    const t = document.createElement('canvas'); t.width = t.height = 80; t.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, 80, 80);
    const s = document.createElement('canvas'); s.width = s.height = 96; const x = s.getContext('2d', { willReadFrequently: true });
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { x.globalAlpha = .09; x.drawImage(t, 8 + i * 1.1, 8 + j * 1.1); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, 96, 96); return new THREE.CanvasTexture(s);
  };
  const geo = new THREE.PlaneGeometry(1, 1, 72, 72);
  const stickers = STICKERS.map((d, i) => {
    const a = art[d.id], t = {};
    for (const k in a) { t[k] = tex(a[k]); if (!k.startsWith('data')) t[k].colorSpace = THREE.SRGBColorSpace; }
    const g = geo.clone(); g.scale(d.s, d.s, 1);
    const mesh = new THREE.Mesh(g, stickerMaterial(d.kind, t, [d.s, d.s])); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; scene.add(mesh);
    const home = new THREE.Object3D(); home.position.set(d.x, d.y, FACE + .012 + i * .012); home.rotation.z = d.r; card.add(home);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(d.s * 1.2, d.s * 1.2), new THREE.MeshBasicMaterial({ map: shadowOf(a.color), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    sh.position.set(.035, -.05, -.007); home.add(sh);
    const sm = document.createElement('canvas'); sm.width = sm.height = 64; const sx = sm.getContext('2d', { willReadFrequently: true }); sx.drawImage(a.color, 0, 0, 64, 64);
    const px = sx.getImageData(0, 0, 64, 64).data;
    const o = { d, mesh, home, sh, u: mesh.material.userData.u, on: calm ? 1 : 0, out: 0, peel: 0, lift: 0, hover: 0, anim: null, solid: uv => px[((63 - (uv.y * 63 | 0)) * 64 + (uv.x * 63 | 0)) * 4 + 3] > 100 };
    const li = document.createElement('li'), b = document.createElement('button'); b.textContent = 'Peel off ' + d.name; b.onclick = () => peelOff(o); li.append(b); $('peelers').append(li);
    return o;
  });

  /* ---- sparks when a sticker lands ---- */
  const NP = 420, sp = { p: new Float32Array(NP * 3), v: new Float32Array(NP * 3), l: new Float32Array(NP), c: new Float32Array(NP * 3), i: 0 };
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp.p, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sp.c, 3)); sg.setAttribute('life', new THREE.BufferAttribute(sp.l, 1));
  const spark = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 } },
    vertexShader: 'attribute float life; attribute vec3 color; varying vec4 c; uniform float px; void main(){ c=vec4(color,life); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=life>0.?px*(.4+life)/-m.z:0.; }',
    fragmentShader: 'varying vec4 c; void main(){ vec2 q=gl_PointCoord-.5; float d=smoothstep(.5,.0,length(q)); gl_FragColor=vec4(c.rgb*(1.+5.*d)*c.a*d,1.); }' }));
  spark.frustumCulled = false; scene.add(spark);
  const TINT = { holo: [.8, 1, .9], glitter: [.4, 1, .5], gold: [1, .7, .2], lens: [1, .3, .2], patch: [.5, .7, 1] }, tmp = new THREE.Vector3();
  const burst = o => {
    const n = 70;
    for (let k = 0; k < n; k++) { const i = sp.i = (sp.i + 1) % NP, a = k / n * 6.283 + Math.random() * .2, r = o.d.s * .42, v = 2.5 + Math.random() * 6;
      tmp.set(o.d.x + Math.cos(a) * r, o.d.y + Math.sin(a) * r, FACE + .06).applyMatrix4(card.matrixWorld).toArray(sp.p, i * 3);
      tmp.set(Math.cos(a) * v, Math.sin(a) * v, .5 + Math.random() * 3).transformDirection(card.matrixWorld).multiplyScalar(v).toArray(sp.v, i * 3);
      sp.l[i] = .55 + Math.random() * .45; const c = TINT[o.d.kind], w = Math.random() * .6; for (let j = 0; j < 3; j++) sp.c[i * 3 + j] = mix(c[j], 1, w); }
    sg.attributes.color.needsUpdate = true;
  };

  /* ---- post ---- */
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .5, 1.25); composer.addPass(bloom); composer.addPass(new OutputPass());

  /* ---- layout ---- */
  let small = false, camZ = 20, lift = 0;
  const size = () => {
    const w = innerWidth, h = innerHeight, r = w / h; small = matchMedia('(max-width:760px),(max-aspect-ratio:6/5)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
    const top = small ? 76 : 34, bot = small ? 136 : 34, usable = (h - top - bot) / h, t = Math.tan(cam.fov * Math.PI / 360) * 2;
    camZ = Math.max((H + .25) / (t * usable), (W + .5) / (t * r)); lift = ((bot - top) / 2 / h) * t * camZ;
    root.style.setProperty('--card', Math.round(h * W / (t * (camZ - FACE))) + 'px'); // phones line the buttons up with the card
    cam.aspect = r; cam.position.set(0, 0, camZ); cam.updateProjectionMatrix(); spark.material.uniforms.px.value = h * renderer.getPixelRatio() * .16;
  };
  addEventListener('resize', size); size();

  /* ---- state ---- */
  const S = { rx: 0, ry: 0, vx: 0, vy: 0, tx: 0, ty: 0, z: 0, vz: 0, drag: false, px: 0, py: 0, sx: 0, sy: 0, face: 0, open: null, focus: 0, ox: 0, oy: 0, ovx: 0, ovy: 0, intro: calm ? 9 : 0, sweep: null };
  let no = 0, fin = 0; const pu = plateMat.userData.u, roll = () => 1 + Math.floor(Math.random() * 99999);
  const parse = () => { const m = /^#(?:([a-z]+)-)?(\d{1,5})$/.exec(location.hash); if (!m || !+m[2]) return null; const f = m[1] ? FINISHES.findIndex(x => x.id === m[1]) : 0; return f < 0 ? null : [f, +m[2]]; };
  const setPlate = (f, n) => {
    fin = f; no = n; steel.next(f, n); pu.uOld.value = steel.a.texture; pu.uNew.value = steel.b.texture;
    picks.forEach((b, i) => b.setAttribute('aria-pressed', i === f));
    try { history.replaceState(null, '', location.search + '#' + FINISHES[f].id + '-' + n); } catch {}
  };
  const change = (f, n) => { if (S.sweep !== null || S.intro < 9 || S.stage !== undefined) return; pu.uRaw.value = 0; setPlate(f, n); S.sweep = calm ? 1 : 0; pu.uSweep.value = S.sweep; };
  const picks = FINISHES.map((f, i) => { const b = document.createElement('button'); b.style.backgroundImage = `url(img/${f.id}.png)`; b.title = f.name; b.setAttribute('aria-label', f.name + ' finish'); b.onclick = () => change(i, roll()); $('again').before(b); return b; });
  const first = parse() || [0, roll()];
  $('again').onclick = () => change(fin, roll());
  addEventListener('hashchange', () => { const h = parse(); if (h && (h[0] !== fin || h[1] !== no)) change(...h); });

  const hitCard = (x, y, k) => { S.vx += -y * k * .22; S.vy += x * k * .3; S.vz -= k * 1.5; };
  const land = o => { hitCard(o.d.x, o.d.y, 1.9); burst(o); };

  function peelOff(o) {
    if (S.open || S.intro < 9) return;
    if (Math.round(S.ty / Math.PI) % 2) S.ty += Math.PI;
    S.open = o; S.ox = S.oy = S.ovx = 0; S.ovy = 0; o.anim = { t: 0, dir: 1 }; root.classList.add('peeled', 'learned');
    $('iname').textContent = o.d.name; $('ifinish').textContent = o.d.finish; $('itext').textContent = o.d.text; $('ilink').textContent = o.d.go; $('ilink').href = o.d.link; $('info').hidden = false;
    if (document.activeElement?.closest?.('#peelers')) $('iback').focus();
  }
  function stick() { const o = S.open; if (!o || o.anim) return; o.anim = { t: 0, dir: -1 }; $('info').hidden = true; root.classList.remove('peeled'); S.open = null; }
  $('iback').onclick = stick; addEventListener('keydown', e => { if (e.key === 'Escape') stick(); else if (!S.open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') ) turn(e.key === 'ArrowLeft' ? -1 : 1); });
  const turn = d => { if (S.intro < 9) return; S.ty = (Math.round(S.ty / Math.PI) + d) * Math.PI; };
  $('flip').onclick = () => turn(1); $('more').onclick = nextLine;
  // paint the other lines ahead of time, in quiet moments, so a tap never stutters
  const ahead = i => { if (i < LINES.length) (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => { renderer.initTexture(lineTex(i)); ahead(i + 1); }); }; setTimeout(() => ahead(0), 5500);

  /* ---- hands ---- */
  const cv = $('gl'), ray = new THREE.Raycaster(), m2 = new THREE.Vector2();
  const pick = e => {
    m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, cam);
    if (Math.cos(S.ry) < .2) return null;
    return ray.intersectObjects(stickers.filter(o => !o.anim && !o.out).map(o => o.mesh)).map(h => [stickers.find(o => o.mesh === h.object), h.uv]).find(([o, uv]) => o.solid(uv))?.[0] || null;
  };
  const onBack = e => { if (Math.cos(S.ry) > -.6 || S.intro < 9 || S.stage !== undefined) return false; m2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(m2, cam); return ray.intersectObject(plate).length > 0; };
  let moved = 0, last = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); S.drag = true; moved = 0; S.sx = e.clientX; S.sy = e.clientY; last = performance.now(); cv.classList.add('grab'); };
  cv.onpointermove = e => {
    S.px = e.clientX / innerWidth * 2 - 1; S.py = e.clientY / innerHeight * 2 - 1;
    if (!S.drag) { if (e.pointerType === 'mouse') { const h = S.open ? null : pick(e); stickers.forEach(o => o.want = o === h); cv.classList.toggle('hit', !!h || (!S.open && onBack(e))); } return; }
    const dx = e.clientX - S.sx, dy = e.clientY - S.sy, n = performance.now(), dt = Math.max(8, n - last) / 1000; S.sx = e.clientX; S.sy = e.clientY; last = n; moved += Math.abs(dx) + Math.abs(dy);
    const k = small ? .0095 : .0075;
    if (S.open) { S.oy += dx * k; S.ox += dy * k; S.ovy = dx * k / dt; S.ovx = dy * k / dt; }
    else if (S.intro >= 9) { S.ry += dx * k; S.rx = clamp(S.rx + dy * k, -1.1, 1.1); S.vy = dx * k / dt * .6 + S.vy * .4; S.vx = dy * k / dt * .6 + S.vx * .4; if (moved > 60) root.classList.add('learned'); }
  };
  const up = e => {
    if (!S.drag) return; S.drag = false; cv.classList.remove('grab');
    if (performance.now() - last > 90) S.vx = S.vy = 0;
    if (moved < 7 && e.type === 'pointerup') { if (S.open) { if (moved < 3) stick(); } else { const h = pick(e); if (h) return peelOff(h); if (onBack(e)) { nextLine(); root.classList.add('tapped'); } } }
    if (!S.open) { S.ty = Math.round((S.ry + clamp(S.vy, -14, 14) * .22) / Math.PI) * Math.PI; S.vy = clamp(S.vy, -16, 16); }
    if (e.pointerType !== 'mouse') S.px = S.py = 0;
  };
  cv.onpointerup = up; cv.onpointercancel = up; document.addEventListener('pointerleave', () => { S.px = S.py = 0; });
  // phones: tilt the phone, tilt the card (needs https; iOS asks first)
  let tilt = [0, 0], base = null;
  const listen = () => addEventListener('deviceorientation', e => { if (e.gamma == null) return; base ??= [e.beta, e.gamma]; base[0] = mix(base[0], e.beta, .004); base[1] = mix(base[1], e.gamma, .004); tilt = [clamp((e.beta - base[0]) / 40, -.6, .6), clamp((e.gamma - base[1]) / 40, -.6, .6)]; });
  if (matchMedia('(pointer:coarse)').matches && window.DeviceOrientationEvent) { if (DeviceOrientationEvent.requestPermission) cv.addEventListener('click', () => DeviceOrientationEvent.requestPermission().then(r => r === 'granted' && listen()).catch(() => {}), { once: true }); else listen(); }

  /* ---- every frame ---- */
  const spring = (x, v, to, k, c, dt) => { v += ((to - x) * k - v * c) * dt; return [x + v * dt, v]; };
  const P0 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), S0 = new THREE.Vector3(), P1 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), S1 = new THREE.Vector3(), E = new THREE.Euler();
  const LAND = 2.35, GAP = .3; let clock = 0, sx = 0, sy = 0;
  function step(dt) {
    clock += dt;
    if (S.intro < 9) {
      const t = S.intro += dt, a = outCubic(t / 1.7);
      S.ry = mix(-Math.PI * 3.1, 0, a); S.rx = mix(.9, 0, a); S.z = mix(-9, 0, a); card.userData.y = mix(-13, 0, outCubic(t / 1.25)); S.ty = 0; S.vx = S.vy = S.vz = 0;
      plateMat.userData.u.uSweep.value = clamp((t - .75) / 1.35, 0, 1);
      stickers.forEach((o, i) => { const u = (t - LAND - i * GAP) / .26 + 1; if (u >= 0 && !o.on && !o.drop) o.drop = 1e-6; });
      if (t > 1.72) { S.intro = 9; S.stage = t; }
    } else if (S.stage !== undefined) {
      S.stage += dt; plateMat.userData.u.uSweep.value = clamp((S.stage - .75) / 1.35, 0, 1);
      stickers.forEach((o, i) => { if (!o.on && !o.drop && S.stage > LAND + i * GAP - .26) o.drop = 1e-6; });
      if (S.stage > LAND + 5 * GAP + .3) { delete S.stage; plateMat.userData.u.uRaw.value = 0; root.classList.remove('intro'); }
    }
    if (tally.n !== null && !root.classList.contains('intro')) {
      tally.t += dt; const base = tally.n - (tally.isNew ? 1 : 0), a = calm ? 1 : outCubic(tally.t / .9);
      const now = tally.isNew && tally.t < 1.35 && !calm ? Math.round(base * a) : a < 1 ? Math.round(base * a) : tally.n;
      if (tally.isNew && !calm && now === tally.n && !tally.done) { tally.done = true; tally.flash = 1; S.vx += .5; S.vy += .5; }
      drawCount(now);
    }
    tally.flash = Math.max(0, tally.flash - dt * 1.6); lcdGlow[1].setScalar(1.7 + tally.flash * 4);
    { const w = FINISHES[fin].wall, k = calm ? 1 : 1 - Math.exp(-dt * 3.2), u = back.material.uniforms; u.hi.value.lerp(tmp.set(...w[0]), k); u.lo.value.lerp(tmp.set(...w[1]), k); }
    if (S.sweep !== null) { S.sweep = Math.min(1, S.sweep + dt / 1.7); plateMat.userData.u.uSweep.value = S.sweep; if (S.sweep >= 1) S.sweep = null; }
    if (S.intro >= 9) {
      if (!S.drag || S.open) { [S.ry, S.vy] = spring(S.ry, S.vy, S.ty, 46, 8.5, dt); [S.rx, S.vx] = spring(S.rx, S.vx, 0, 60, 8, dt); }
      [S.z, S.vz] = spring(S.z, S.vz, 0, 160, 13, dt);
      const f = Math.round(S.ry / Math.PI); S.face = f;
      if (S.stage === undefined) { const c = Math.cos(S.ry); stepWall(dt, c < -.8, c > .3); root.classList.toggle('behind', c < -.3); }
    }
    const focus = S.open ? 1 : 0; S.focus = mix(S.focus, focus, 1 - Math.exp(-dt * 6));
    // hover and idle sway keep light moving over the foil
    const idle = calm ? 0 : 1, live = S.drag ? .3 : 1;
    const tx = (-S.py * -.16 + tilt[0] + Math.sin(clock * .7) * .05 * idle) * live, ty = (S.px * .26 + tilt[1] + Math.sin(clock * .53 + 1) * .11 * idle) * live;
    sx = mix(sx, tx, 1 - Math.exp(-dt * 7)); sy = mix(sy, ty, 1 - Math.exp(-dt * 7));
    const back_ = small ? 3 : 6, fx_ = small ? 0 : -.2 * 2 * Math.tan(cam.fov * Math.PI / 360) * (camZ + back_) * cam.aspect;
    card.position.set(S.focus * fx_, (card.userData.y || 0) + lift + (small ? S.focus * 1.5 : 0), S.z - S.focus * back_); card.rotation.set(S.rx + sx * (1 - S.focus * .5), S.ry + sy * (1 - S.focus * .5) , 0, 'XYZ');
    card.updateMatrixWorld(true);
    const dim = 1 - .62 * S.focus; plateMat.userData.u.uDim.value = dim; dimmable.forEach(([m, c]) => m.color.copy(c).multiplyScalar(dim)); enamel.envMapIntensity = brass.envMapIntensity = dim;
    back.material.uniforms.dim.value = 1 - .3 * S.focus;
    { const c = Math.abs(Math.cos(card.rotation.y)), s = Math.abs(Math.sin(card.rotation.y)); back.material.uniforms.sp.value.set(card.position.x * 1.2 + 1.3, card.position.y * 1.2 - 1.5); back.material.uniforms.ss.value.set(2.2 * c + .3 * s, 3.9 * Math.abs(Math.cos(card.rotation.x))); back.material.uniforms.sa.value = clamp(1 + S.z / 9, 0, 1); }

    if (S.open && !S.drag) { [S.oy, S.ovy] = spring(S.oy, S.ovy, 0, 26, 5, dt); [S.ox, S.ovx] = spring(S.ox, S.ovx, 0, 26, 5, dt); }
    const view = 2 * Math.tan(cam.fov * Math.PI / 360);
    for (const o of stickers) {
      let extra = 0, scale = 1;
      if (o.drop) { o.drop += dt / .26; const u = Math.min(1, o.drop); o.on = 1; extra = 5 * (1 - u * u * u); scale = 1 + .5 * (1 - u); if (u >= 1) { o.drop = 0; land(o); } }
      if (o.anim) {
        o.anim.t += dt / (calm ? .01 : o.anim.dir > 0 ? 1.05 : .62); const t = clamp(o.anim.t, 0, 1);
        if (o.anim.dir > 0) { o.peel = .78 * smooth(t / .5) * (1 - smooth((t - .5) / .5)); o.out = smooth((t - .3) / .7); }
        else { o.out = 1 - t * t * t; o.peel = .22 * Math.sin(t * Math.PI); }
        if (t >= 1) { if (o.anim.dir < 0) land(o); o.anim = null; o.peel = 0; }
      }
      o.hover = mix(o.hover, o.want && !o.out && !S.open ? 1 : 0, 1 - Math.exp(-dt * 10));
      o.u.uPeel.value = o.anim ? o.peel : o.hover * .17; o.u.uCurl.value = mix(.2, .34, o.out) * o.d.s / 2.5;
      o.mesh.visible = !!o.on; const m = o.home.matrixWorld;
      m.decompose(P0, Q0, S0);
      if (extra) P0.add(tmp.set(0, 0, extra).applyQuaternion(Q0));
      S0.setScalar(scale);
      if (o.out > 0) {
        // held up to the camera
        const z = camZ * .42, h = view * (camZ - z), w = h * cam.aspect, fit = small ? Math.min(w * .84, h * .48) : Math.min(h * .7, w * .42);
        P1.set(small ? 0 : -w * .2, small ? h * .17 : 0, z); const live2 = S.open === o;
        E.set(S.ox + sx * 1.5 , S.oy + sy * 1.6, Math.sin(clock * .6) * .02); Q1.setFromEuler(E); S1.setScalar(fit / o.d.s);
        P0.lerp(P1, o.out); P0.z += Math.sin(o.out * Math.PI) * 1.2; Q0.slerp(Q1, o.out); S0.lerp(S1, o.out);
      }
      o.mesh.matrix.compose(P0, Q0, S0); o.mesh.matrixWorldNeedsUpdate = true;
      o.u.uLens.value = P0.x / Math.hypot(P0.x, P0.y, camZ - P0.z); // judge the lens angle from the sticker itself, not from where it is on screen
      const off = clamp(o.out * 3 + extra * .4, 0, 1); o.sh.material.opacity = o.on ? .85 * (1 - off) * dim : 0; o.sh.scale.setScalar(1 + extra * .06 + o.hover * .02);
      o.u.uDim.value = S.open && S.open !== o ? dim : mix(dim, 1, Math.max(o.out, 1 - S.focus));
    }
    let alive = false;
    for (let i = 0; i < NP; i++) if (sp.l[i] > 0) { alive = true; sp.l[i] -= dt * 1.7; const j = i * 3, k = Math.exp(-dt * 4); sp.v[j] *= k; sp.v[j + 1] = sp.v[j + 1] * k - 5 * dt; sp.v[j + 2] *= k; sp.p[j] += sp.v[j] * dt; sp.p[j + 1] += sp.v[j + 1] * dt; sp.p[j + 2] += sp.v[j + 2] * dt; }
    spark.visible = alive; if (alive) { sg.attributes.position.needsUpdate = true; sg.attributes.life.needsUpdate = true; }
  }

  setPlate(...first); back.material.uniforms.hi.value.set(...FINISHES[fin].wall[0]); back.material.uniforms.lo.value.set(...FINISHES[fin].wall[1]);
  if (calm) { plateMat.userData.u.uRaw.value = 0; plateMat.userData.u.uSweep.value = 1; root.classList.remove('intro'); } else plateMat.userData.u.uSweep.value = 0;
  // compile every shader and upload every texture before the show starts, even for things still off screen
  step(0); card.traverse(o => { o.frustumCulled = false; }); stickers.forEach(o => { o.mesh.visible = true; }); spark.visible = true;
  await renderer.compileAsync(scene, cam).catch(() => {}); composer.render();
  cv.classList.add('on'); $('wait').classList.add('gone');
  // ?hand: step the animation by hand, for screenshots
  if (new URLSearchParams(location.search).has('hand')) { window.cardDev = { wall, nextLine, swatches: () => FINISHES.map((f, i) => [f.id, steel.swatch(i, f.seed)]), S, change, tally, stickers, peelOff, stick, turn, step: n => { for (let i = 0; i < n * 60; i++) step(1 / 60); composer.render(); } }; return; }
  let then = performance.now();
  renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - then) / 1000); then = now; for (let n = Math.ceil(dt / .017) || 1, i = 0; i < n; i++) step(dt / n); composer.render(); });
}
