// Shared by the three signature wall mock-ups: the people, the 3D stage, the signing sheet.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RGBELoader } from './lib/RGBELoader.js';
import { countVisit } from '../../card/counter.js';

export const $ = id => document.getElementById(id);
export const params = new URLSearchParams(location.search);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rnd = (n, k = 0) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---- people. Samples stand in for real visitors; anyone who signs in the preview is kept by dev/serve.py ---- */
const NAMES = 'Meera,Jonas,Aarav,Lucía,Kabir,Hannah,Tenzin,Ishita,Omar,Freya,Rohan,Mei,Zoya,Mateo,Ananya,Elif,Dev,Sofia,Arjun,Nils,Priya,Kofi,Tara,Leo,Farah,Vikram,Yuki,Naina,Pablo,Simran'.split(',');
const HANDS = [['Mrs', 1.05], ['Mr', 1], ['Reenie', 1.5], ['Homemade', .8], ['Rock', .72], ['Herr', 1.05]];
const sample = (no, slot) => ({ no, slot, name: NAMES[(no * 7 + 3) % 30], date: new Date(Date.UTC(2026, 11, 23 + (no % 2), 9)).toISOString().slice(0, 10), hand: HANDS[no % 6], sample: true });
export const full = params.has('full');
export const people = [];
export let nextSlot = 12;

const okSig = s => Array.isArray(s) && s.length < 200 && s.every(l => Array.isArray(l) && l.length < 4000 && l.every(Number.isFinite));
export async function loadPeople() {
  const faces = [...HANDS.map(h => `40px ${h[0]}`), '700 40px Barlow', '400 40px Dela', '600 40px Figtree', '400 40px Figtree'];
  const [visit, wall] = await Promise.all([countVisit(), fetch('/wall.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({})), ...faces.map(f => document.fonts.load(f).catch(() => {}))]);
  for (let i = 0; i < 12; i++) people.push(sample(i + 1, i));
  Object.entries(wall || {}).filter(([, p]) => p && okSig(p.sig)).sort((a, b) => a[1].at - b[1].at)
    .forEach(([no, p]) => people.push({ no: +no, slot: nextSlot++, name: String(p.name).slice(0, 24), date: String(p.date).slice(0, 10), sig: p.sig }));
  if (full) for (let i = 0; i < 108; i++) people.push(sample(101 + i, nextSlot + 1 + i));
  return visit;
}
export const niceDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/* ---- drawing a signature: real ones are pen strokes in a 1000 x 400 box, samples use handwriting fonts ---- */
function trace(x, line, limit) {
  x.beginPath(); x.moveTo(line[0], line[1]); const n = Math.min(line.length / 2, limit);
  if (n < 2) x.lineTo(line[0] + .1, line[1]);
  for (let i = 1; i < n - 1; i++) x.quadraticCurveTo(line[i * 2], line[i * 2 + 1], (line[i * 2] + line[i * 2 + 2]) / 2, (line[i * 2 + 1] + line[i * 2 + 3]) / 2);
  if (n >= 2) x.lineTo(line[(Math.ceil(n) - 1) * 2], line[(Math.ceil(n) - 1) * 2 + 1]);
  x.stroke();
}
// passes: [[width, colour], ...] painted one over the other, so a groove can be built from wide to narrow
export function drawSig(x, p, X, Y, W, H, passes, upto = 1) {
  x.save(); x.lineCap = x.lineJoin = 'round';
  if (p.sig) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9, total = 0;
    for (const l of p.sig) { total += l.length / 2; for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); c = Math.max(c, l[i]); b = Math.min(b, l[i + 1]); d = Math.max(d, l[i + 1]); } }
    const s = Math.min(W / Math.max(c - a, 120), H / Math.max(d - b, 90));
    x.translate(X + W / 2, Y + H / 2); x.scale(s, s); x.translate(-(a + c) / 2, -(b + d) / 2);
    for (const [w, col] of passes) { x.lineWidth = w / s; x.strokeStyle = col; let left = total * upto; for (const l of p.sig) { if (left <= 0) break; trace(x, l, left); left -= l.length / 2; } }
  } else {
    x.beginPath(); x.rect(0, 0, X + W * upto + (upto === 1 ? 999 : 0), 9999); if (upto < 1) x.clip();
    let size = H * .95 * p.hand[1]; x.font = `${size}px ${p.hand[0]}`; size *= Math.min(1, W * .94 / x.measureText(p.name).width); x.font = `${size}px ${p.hand[0]}`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.translate(X + W / 2, Y + H / 2); x.rotate((rnd(p.no, 2) - .6) * .12);
    const thin = passes[passes.length - 1][0];
    for (const [w, col] of passes) { x.strokeStyle = x.fillStyle = col; x.lineWidth = Math.max(.1, w - thin * .55); x.strokeText(p.name, 0, 0); if (w === thin) x.fillText(p.name, 0, 0); }
  }
  x.restore();
}
// Code 39, so a barcode reader really does read the number
const C39 = { 0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', '*': '010010100' };
export const no6 = n => String(n).padStart(6, '0');
export function barcode(x, no, X, Y, W, H) {
  const code = `*${no6(no)}*`, unit = W / (code.length * 16 - 1); let at = X;
  for (const ch of code) { [...C39[ch]].forEach((w, i) => { const u = unit * (w === '1' ? 3 : 1); if (i % 2 === 0) x.fillRect(at, Y, u, H); at += u; }); at += unit; }
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const texture = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

// Cuts a drawing into a surface. cut.r is height (.5 is flat). u.inlay fills the cut with metal, u.wet darkens and glosses the rest.
export function engrave(m, cut, { depth = 2, dark = .45, texel = 1 / 700, aspect = 1.5, inlay = null } = {}) {
  const u = m.userData.u = { uCut: { value: cut }, uDepth: { value: depth }, uDark: { value: dark }, uE: { value: new THREE.Vector2(texel, texel * aspect) }, uWet: { value: 0 }, uInlay: { value: inlay ? 1 : 0 }, uMetal: { value: new THREE.Color(inlay || '#fff') } };
  m.customProgramCacheKey = () => 'engrave';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCut; varying vec2 vC; varying vec3 vTx,vTy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aCut; vTx=normalize(normalMatrix*vec3(1,0,0)); vTy=normalize(normalMatrix*vec3(0,1,0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCut; uniform float uDepth,uDark,uWet,uInlay; uniform vec2 uE; uniform vec3 uMetal; varying vec2 vC; varying vec3 vTx,vTy; float hC(vec2 p){ return texture2D(uCut,p,.7).r; }')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat groove=clamp((.47-texture2D(uCut,vC).r)*3.2,0.,1.), fill=uInlay*smoothstep(.45,.8,groove)*texture2D(uCut,vC).g; diffuseColor.rgb*=mix(1.,uDark,groove)*mix(1.,.5,uWet); diffuseColor.rgb=mix(diffuseColor.rgb,uMetal,fill);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.3,uWet),.24,fill);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,fill);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 g=vec2(hC(vC+vec2(uE.x,0.))-hC(vC-vec2(uE.x,0.)),hC(vC+vec2(0.,uE.y))-hC(vC-vec2(0.,uE.y))); normal=normalize(normal-(normalize(vTx)*g.x+normalize(vTy)*g.y)*uDepth*mix(1.,.55,fill)); }');
  };
  return m;
}
export const GROOVE = (w, lip = 1) => [[w * 2.9, `rgb(${128 + 8 * lip},0,0)`], [w * 2.4, `rgb(${128 + 20 * lip},0,0)`], [w * 1.9, `rgb(${128 + 12 * lip},0,0)`], [w * 1.5, 'rgb(104,0,0)'], [w * 1.15, 'rgb(70,255,0)'], [w * .8, 'rgb(38,255,0)']];

/* ---- stage ---- */
export async function stage({ hdr, blur = .2, light = 1, back = 1, exposure = 1, bloom = .25, fov = 30, turn = 0, lit = turn }) {
  const cv = $('gl'), renderer = new THREE.WebGLRenderer({ canvas: cv, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, .5, 120);
  const env = await new RGBELoader().loadAsync(`img/${hdr}.hdr`); env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = scene.background = env; scene.backgroundBlurriness = blur; scene.environmentIntensity = light; scene.backgroundIntensity = back;
  scene.environmentRotation.y = lit; scene.backgroundRotation.y = turn;
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target);
  const glow = new UnrealBloomPass(new THREE.Vector2(4, 4), bloom, .5, 1); composer.addPass(new RenderPass(scene, cam)); composer.addPass(glow); composer.addPass(new OutputPass());
  const st = { cv, renderer, scene, cam, frame: null, resize: null, drag: null, tap: null, px: 0, py: 0 };
  const size = () => { const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); cam.aspect = w / h; st.resize?.(w / h); cam.updateProjectionMatrix(); };
  addEventListener('resize', size);
  let held = null, moved = 0;
  cv.addEventListener('pointerdown', e => { held = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { st.px = e.clientX / innerWidth * 2 - 1; st.py = e.clientY / innerHeight * 2 - 1; if (!held) return; const dx = e.clientX - held[0], dy = e.clientY - held[1]; held = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 40 && $('say').dataset.hello) { $('say').textContent = ''; delete $('say').dataset.hello; } st.drag?.(dx, dy); });
  const ray = new THREE.Raycaster();
  cv.addEventListener('pointerup', e => { if (held && moved < 8) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); st.tap?.(ray); } held = null; });
  cv.addEventListener('pointercancel', () => { held = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); st.drag?.(-e.deltaX * .6, -e.deltaY * .6, true); }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k) { e.preventDefault(); st.drag?.(...k); } });
  st.go = () => { size(); let last = performance.now(); const step = dt => { st.frame(dt); composer.render(); }; step(0); $('gl').classList.add('on'); renderer.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); }); };
  return st;
}
export const photo = (name, kind, rep) => { const t = new THREE.TextureLoader().load(`img/${name}_${kind}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace; return t; };

/* ---- the page around it. show(person) moves to a place; add(person) puts a new signature up ---- */
export function page({ visit, show, add, ink, words }) {
  const say = t => { $('say').textContent = t; delete $('say').dataset.hello; }, mine = () => visit && people.find(p => p.no === visit.no && !p.sample);
  const select = p => { show(p); say(`No. ${p.no}, ${p.name}. Signed ${niceDate(p.date)}.${p.sample ? ' (sample)' : ''}`); $('done').hidden = true; };
  const link = no => `${location.origin}${location.pathname}?no=${no}`;
  const main = $('main');
  const refresh = () => { const m = mine(); main.disabled = !visit; main.textContent = !visit ? 'No number right now' : m ? `Go to No. ${m.no}` : `Sign as No. ${visit.no}`; };
  main.onclick = () => { const m = mine(); if (m) { select(m); offer(m); } else { $('sheet').showModal(); fit(); $('name').focus(); } };
  $('find').onsubmit = e => { e.preventDefault(); const n = parseInt($('q').value), p = people.find(p => p.no === n); $('q').blur(); p ? select(p) : say(n ? `No. ${n} hasn’t signed.` : 'Type a visitor number.'); };
  const offer = p => { $('done').hidden = false; $('dno').textContent = `You’re No. ${p.no}`; $('url').value = link(p.no); $('mailnote').textContent = ''; };
  $('close').onclick = () => { $('done').hidden = true; };
  $('copy').onclick = async () => { const u = $('url'); let ok = false; try { await navigator.clipboard.writeText(u.value); ok = true; } catch { u.select(); ok = document.execCommand('copy'); } $('copy').textContent = ok ? 'Copied' : 'Press and hold to copy'; setTimeout(() => { $('copy').textContent = 'Copy link'; }, 2000); };
  $('mail').onsubmit = e => { e.preventDefault(); $('mailnote').textContent = 'Mock-up: the email was not saved or sent.'; };

  /* signing sheet */
  const pad = $('pad'), x = pad.getContext('2d'); let sig = [], line = null, points = 0;
  const paint = () => { x.setTransform(pad.width / 1000, 0, 0, pad.height / 400, 0, 0); x.clearRect(0, 0, 1000, 400); x.lineCap = x.lineJoin = 'round'; for (const [w, col, ox, oy] of ink) { x.save(); x.translate(ox || 0, oy || 0); x.lineWidth = w; x.strokeStyle = col; for (const l of sig) trace(x, l, 1e9); x.restore(); } $('padhint').hidden = sig.length > 0; };
  const fit = () => { const r = pad.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); pad.width = r.width * d; pad.height = r.height * d; paint(); };
  const at = e => { const r = pad.getBoundingClientRect(); return [clamp(Math.round((e.clientX - r.left) / r.width * 1000), 0, 1000), clamp(Math.round((e.clientY - r.top) / r.height * 400), 0, 400)]; };
  pad.onpointerdown = e => { if (points > 1500 || sig.length > 100) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); line = at(e); sig.push(line); points++; paint(); };
  pad.onpointermove = e => { if (!line) return; for (const c of e.getCoalescedEvents?.() || [e]) { const [a, b] = at(c), n = line.length; if (points < 1500 && Math.hypot(a - line[n - 2], b - line[n - 1]) > 5) { line.push(a, b); points++; } } paint(); };
  pad.onpointerup = pad.onpointercancel = () => { line = null; };
  $('clear').onclick = () => { sig = []; points = 0; paint(); };
  $('cancel').onclick = () => $('sheet').close();
  $('sheet').addEventListener('close', () => main.focus()); addEventListener('resize', () => { if ($('sheet').open) fit(); });
  $('form').onsubmit = async e => {
    e.preventDefault(); const name = $('name').value.trim().slice(0, 24), err = $('err'); err.textContent = '';
    if (!name) { err.textContent = 'Add your name.'; $('name').focus(); return; } if (points < 5) { err.textContent = 'Sign in the box first.'; return; }
    const p = { name, date: new Date().toISOString().slice(0, 10), at: Date.now(), sig }; $('go').disabled = true;
    try { const r = await fetch(`/wall/${visit.no}.json`, { method: 'PUT', body: JSON.stringify(p) }); if (!r.ok) throw Error(r.status); }
    catch { err.textContent = 'That didn’t save. Try again.'; $('go').disabled = false; return; }
    $('sheet').close(); const me = { no: visit.no, slot: nextSlot, name, date: p.date, sig }; people.push(me); refresh(); say('');
    await add(me); say(`No. ${me.no}, ${me.name}. ${words.up}`); offer(me);
  };
  $('sno').textContent = visit ? `Visitor No. ${visit.no}` : ''; $('go').textContent = words.go; refresh();
  const q = parseInt(params.get('no')), p = people.find(p => p.no === q);
  if (p) select(p); else if (q) say(`No. ${q} hasn’t signed.`); else { say(words.hello); $('say').dataset.hello = 1; }
  return { select };
}
