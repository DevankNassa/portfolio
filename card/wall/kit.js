// The signature wall's drawing, 3D stage and signing sheet.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RGBELoader } from 'three/addons/RGBELoader.js';
import { sign, leaveEmail, canChange } from '../store.js';
import { DESIGNS, COLOURS, PENS, BOX, drawFace, firstLook, writeLook, penFor, fill } from './face.js';

export const $ = id => document.getElementById(id);
export const params = new URLSearchParams(location.search);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rnd = (n, k = 0) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export const niceDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/* ---- drawing a signature: pen strokes in a 1000 x 400 box ---- */
function trace(x, line, limit) {
  x.beginPath(); x.moveTo(line[0], line[1]); const n = Math.min(line.length / 2, limit);
  if (n < 2) x.lineTo(line[0] + .1, line[1]);
  for (let i = 1; i < n - 1; i++) x.quadraticCurveTo(line[i * 2], line[i * 2 + 1], (line[i * 2] + line[i * 2 + 2]) / 2, (line[i * 2 + 1] + line[i * 2 + 3]) / 2);
  if (n >= 2) x.lineTo(line[(Math.ceil(n) - 1) * 2], line[(Math.ceil(n) - 1) * 2 + 1]);
  x.stroke();
}
// passes: [[width, colour], ...] painted one over the other, so a groove can be built from wide to narrow
export function drawSig(x, p, X, Y, W, H, passes) {
  x.save(); x.lineCap = x.lineJoin = 'round'; x.translate(X, Y); x.scale(W / 1000, H / 400);
  for (const [w, col] of passes) { x.lineWidth = w * 1000 / W; x.strokeStyle = col; for (const l of p.sig) trace(x, l, 1e9); }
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

/* ---- stage ---- */
export async function stage({ sky, lamp, blur = .2, light = 1, back = 1, exposure = 1, bloom = .25, fov = 30, turn = 0, lit = turn }) {
  const cv = $('gl'), renderer = new THREE.WebGLRenderer({ canvas: cv, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, .5, 120);
  const [bg, env] = await Promise.all([sky, lamp].map(n => new RGBELoader().loadAsync(`img/${n}.hdr`))); bg.mapping = env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = env; scene.background = bg; scene.backgroundBlurriness = blur; scene.environmentIntensity = light; scene.backgroundIntensity = back;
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

/* ---- the page around it. show(person) moves to a sticker; add(person) slaps a new one on ---- */
export function page({ visit, people, failed, mine, show, add, preview }) {
  const say = (t, hello) => { $('say').textContent = t; if (hello) $('say').dataset.hello = 1; else delete $('say').dataset.hello; };
  const link = no => `${/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) ? location.origin : 'https://www.devank.dev'}/card/wall/?no=${no}`;
  const main = $('main'); let me = mine;
  const about = p => p.link ? p.name : `No. ${p.no}, ${p.name}. Signed ${niceDate(p.date)}.`;
  const select = p => { show(p); $('done').hidden = true; say(about(p)); $('visit').hidden = !p.link; if (p.link) { $('visit').href = p.link; $('visit').textContent = p.go; } if (p === me) offer(); };
  const refresh = () => { main.disabled = !me && !visit; main.textContent = me ? 'See your sticker' : visit ? 'Leave your sticker' : 'Can’t get a number right now'; };
  const offer = () => { $('done').hidden = false; $('dno').textContent = `You’re on the pole, No. ${me.no}`; $('url').value = link(me.no); $('pending').textContent = me.waiting ? 'Saved. Everyone else will see it once I’ve checked it.' : 'Saved, and everyone can see it.'; let left = false; try { left = !!localStorage.getItem('card-emailed'); } catch {} $('mail').hidden = left; $('change').hidden = !canChange(me.no); };
  main.onclick = () => { if (me) select(me); else open(); };
  $('change').onclick = () => { $('done').hidden = true; open(); };
  $('find').onsubmit = e => { e.preventDefault(); const n = parseInt($('q').value), p = people.find(p => p.no === n); $('q').blur(); p ? select(p) : say(n ? `No. ${n} isn’t on the pole.` : 'Type a visitor number.'); };
  $('close').onclick = () => { $('done').hidden = true; main.focus(); };
  $('copy').onclick = async () => { const u = $('url'); let ok = false; try { await navigator.clipboard.writeText(u.value); ok = true; } catch { u.select(); ok = document.execCommand('copy'); } $('copy').textContent = ok ? 'Copied' : 'Hold it to copy'; setTimeout(() => { $('copy').textContent = 'Copy'; }, 2000); };
  $('mail').onsubmit = async e => {
    e.preventDefault(); const v = $('em').value.trim(), note = $('mailnote'), b = $('send');
    if (!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(v) || v.length > 200) { note.textContent = 'That email doesn’t look right.'; return; }
    b.disabled = true; note.textContent = '';
    try { await leaveEmail(me.no, v); try { localStorage.setItem('card-emailed', '1'); } catch {} $('mail').hidden = true; $('pending').textContent = 'Thanks, I’ve got your email.'; }
    catch (x) { note.textContent = x.refused ? `There’s already an email for No. ${me.no}.` : 'That didn’t save. Try again.'; } b.disabled = false;
  };

  /* signing sheet: they sign straight on the sticker, and the one on the pole behind it changes with them */
  const pad = $('pad'), face = $('face'); let sig = [], line = null, points = 0, look = visit ? firstLook(visit.no) : null, pickedPen = false, later = 0, step = 1;
  const no = () => me?.no ?? visit.no, today = new Date().toISOString().slice(0, 10), draft = () => ({ no: no(), name: $('name').value.trim().slice(0, 24), date: me?.date || today, sig, look });
  const paint = () => { const f = drawFace(draft(), face.width, true).c, x = face.getContext('2d'); x.clearRect(0, 0, face.width, face.height); x.drawImage(f, 0, 0); $('padhint').hidden = step === 1 || sig.length > 0; };
  const soon = () => { clearTimeout(later); later = setTimeout(() => { if ($('sheet').open) preview({ ...draft(), sig: fill(sig), look: { ...look } }); }, 160); };
  const fit = () => { const d = Math.min(devicePixelRatio, 2); face.width = Math.round(face.clientWidth * d); face.height = Math.round(face.width * 2 / 3); paint(); };
  pad.style.cssText = `left:${BOX[0] / 7.68}%;top:${BOX[1] / 5.12}%;width:${BOX[2] / 7.68}%;height:${BOX[3] / 5.12}%`;
  const at = e => { const r = pad.getBoundingClientRect(); return [clamp(Math.round((e.clientX - r.left) / r.width * 1000), 0, 1000), clamp(Math.round((e.clientY - r.top) / r.height * 400), 0, 400)]; };
  pad.onpointerdown = e => { if (points > 1500 || sig.length > 100) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); line = at(e); sig.push(line); points++; paint(); };
  pad.onpointermove = e => { if (!line) return; for (const c of e.getCoalescedEvents?.() || [e]) { const [a, b] = at(c), n = line.length; if (points < 1500 && Math.hypot(a - line[n - 2], b - line[n - 1]) > 5) { line.push(a, b); points++; } } paint(); };
  pad.onpointerup = pad.onpointercancel = () => { if (line) soon(); line = null; };
  $('clear').onclick = () => { sig = []; points = 0; paint(); soon(); };
  $('name').oninput = () => { paint(); soon(); };

  const rows = [['designs', DESIGNS, 'd', 'Sticker'], ['colours', COLOURS, 'c', 'Colour'], ['pens', PENS, 'p']];
  const mark = () => rows.forEach(([id, list, k, label]) => { [...$(id).children].forEach((b, i) => b.setAttribute('aria-pressed', k === 'd' ? list[i][0] === look.d : i === look[k])); if (label) $(id + '-l').textContent = `${label}: ${(k === 'd' ? list.find(x => x[0] === look.d) : list[look[k]])[1]}`; });
  const pick = (k, v) => { look = { ...look, [k]: v }; if (k === 'p') pickedPen = true; if (k === 'd' && !pickedPen) look.p = penFor(v); mark(); paint(); soon(); };
  rows.forEach(([id, list, k]) => list.forEach(([v, name], i) => { const b = document.createElement('button'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.className = k === 'd' ? 'd-' + v : ''; if (k !== 'd') b.style.background = v; b.onclick = () => pick(k, k === 'd' ? v : i); $(id).append(b); }));
  $('shuffle').onclick = () => { const others = DESIGNS.filter(x => x[0] !== look.d), d = others[Math.floor(Math.random() * others.length)][0]; look = { d, c: Math.floor(Math.random() * 7), p: pickedPen ? look.p : penFor(d) }; mark(); paint(); soon(); };

  const go = n => { step = n; $('step1').hidden = n !== 1; $('step2').hidden = n !== 2; pad.hidden = n !== 2; $('sno').textContent = n === 1 ? 'Pick your sticker' : 'Now sign it'; paint(); $(n === 1 ? 'next' : 'prev').focus({ preventScroll: true }); $('sheet').scrollTop = 0; };
  $('next').onclick = () => go(2); $('prev').onclick = () => go(1);
  function open() {
    if (me) { sig = me.sig.map(l => [...l]); points = sig.reduce((n, l) => n + l.length / 2, 0); look = { ...me.look }; pickedPen = true; $('name').value = me.name; }
    $('go').textContent = me ? 'Save the change' : 'Stick it on'; $('go').disabled = false; $('err').textContent = ''; say(''); $('visit').hidden = true;
    $('sheet').showModal(); mark(); go(1); fit(); soon();
  }
  $('cancel').onclick = () => $('sheet').close();
  $('sheet').addEventListener('close', () => { clearTimeout(later); preview(null); main.focus(); }); addEventListener('resize', () => { if ($('sheet').open) fit(); });
  $('form').onsubmit = async e => {
    e.preventDefault(); if (step === 1) return go(2); const name = $('name').value.trim().slice(0, 24), err = $('err'); err.textContent = '';
    if (points < 5) { err.textContent = 'Sign on the sticker first.'; return; } if (!name) { err.textContent = 'Add your name.'; $('name').focus(); return; }
    $('go').disabled = true; const old = me, l = { ...look }, big = fill(sig); let p;
    try { p = await sign(no(), name, big, writeLook(l)); }
    catch (x) { err.textContent = x.refused ? `No. ${no()} has already signed.` : 'That didn’t save. Try again.'; $('go').disabled = false; return; }
    p.look = l; me = p; if (old) people.splice(people.indexOf(old), 1); people.push(me); $('sheet').close(); refresh(); say(''); await add(me, old); say(`No. ${me.no}, ${me.name}. It’s on the pole.`); offer();
  };
  refresh();
  const q = parseInt(params.get('no')), p = people.find(p => p.no === q);
  if (p) select(p); else if (failed) say('The signatures didn’t load. Reload to try again.'); else if (q) say(`No. ${q} isn’t on the pole yet. New stickers show up once I’ve checked them.`); else { say('Drag to turn the pole. Tap a sticker to see whose it is.', true); if (params.has('sign') && visit && !me) setTimeout(() => { if (!$('sheet').open) open(); }, 1300); }
  return { select, focused: !!p };
}
