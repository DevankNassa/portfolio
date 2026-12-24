// The signature wall's drawing, 3D stage and signing sheet.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RGBELoader } from 'three/addons/RGBELoader.js';
import { sign, leaveEmail } from '../store.js';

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
export function drawSig(x, p, X, Y, W, H, passes, upto = 1) {
  x.save(); x.lineCap = x.lineJoin = 'round';
  if (p.sig) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9, total = 0;
    for (const l of p.sig) { total += l.length / 2; for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); c = Math.max(c, l[i]); b = Math.min(b, l[i + 1]); d = Math.max(d, l[i + 1]); } }
    const s = Math.min(W / Math.max(c - a, 120), H / Math.max(d - b, 90));
    x.translate(X + W / 2, Y + H / 2); x.scale(s, s); x.translate(-(a + c) / 2, -(b + d) / 2);
    for (const [w, col] of passes) { x.lineWidth = w / s; x.strokeStyle = col; let left = total * upto; for (const l of p.sig) { if (left <= 0) break; trace(x, l, left); left -= l.length / 2; } }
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

/* ---- the page around it. show(person) moves to a sticker; add(person) slaps a new one on ---- */
export function page({ visit, people, failed, mine, show, add }) {
  const say = (t, hello) => { $('say').textContent = t; if (hello) $('say').dataset.hello = 1; else delete $('say').dataset.hello; };
  const link = no => `${/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) ? location.origin : 'https://www.devank.dev'}/card/wall/?no=${no}`;
  const main = $('main'); let me = mine;
  const about = p => p.link ? p.name : `No. ${p.no}, ${p.name}. Signed ${niceDate(p.date)}.`;
  const select = p => { show(p); $('done').hidden = true; say(about(p)); $('visit').hidden = !p.link; if (p.link) { $('visit').href = p.link; $('visit').textContent = p.go; } if (p === me) offer(); };
  const refresh = () => { main.disabled = !me && !visit; main.textContent = me ? 'See your sticker' : visit ? `Sign as No. ${visit.no}` : 'Can’t get a number right now'; };
  const offer = () => { $('done').hidden = false; $('dno').textContent = `You’re No. ${me.no}`; $('url').value = link(me.no); $('pending').textContent = me.waiting ? 'You can see your sticker now. Everyone else can once Devank has approved it.' : 'It’s on the pole for everyone to see.'; let left = false; try { left = !!localStorage.getItem('card-emailed'); } catch {} $('mail').hidden = left; };
  main.onclick = () => { if (me) select(me); else { $('sheet').showModal(); fit(); $('name').focus(); } };
  $('find').onsubmit = e => { e.preventDefault(); const n = parseInt($('q').value), p = people.find(p => p.no === n); $('q').blur(); p ? select(p) : say(n ? `No. ${n} isn’t on the pole.` : 'Type a visitor number.'); };
  $('close').onclick = () => { $('done').hidden = true; main.focus(); };
  $('copy').onclick = async () => { const u = $('url'); let ok = false; try { await navigator.clipboard.writeText(u.value); ok = true; } catch { u.select(); ok = document.execCommand('copy'); } $('copy').textContent = ok ? 'Copied' : 'Hold to copy'; setTimeout(() => { $('copy').textContent = 'Copy link'; }, 2000); };
  $('mail').onsubmit = async e => {
    e.preventDefault(); const v = $('em').value.trim(), note = $('mailnote'), b = $('send');
    if (!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(v) || v.length > 200) { note.textContent = 'That email doesn’t look right.'; return; }
    b.disabled = true; note.textContent = '';
    try { await leaveEmail(me.no, v); try { localStorage.setItem('card-emailed', '1'); } catch {} $('mail').hidden = true; $('pending').textContent = 'Thanks, Devank has your email.'; }
    catch (x) { note.textContent = x.refused ? `There’s already an email for No. ${me.no}.` : 'That didn’t save. Try again.'; } b.disabled = false;
  };

  /* signing sheet */
  const pad = $('pad'), x = pad.getContext('2d'); let sig = [], line = null, points = 0;
  const paint = () => { x.setTransform(pad.width / 1000, 0, 0, pad.height / 400, 0, 0); x.clearRect(0, 0, 1000, 400); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = '#141414'; for (const l of sig) trace(x, l, 1e9); $('padhint').hidden = sig.length > 0; };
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
    $('go').disabled = true; let p;
    try { p = await sign(visit.no, name, sig); }
    catch (x) { err.textContent = x.refused ? `No. ${visit.no} has already signed.` : 'That didn’t save. Try again.'; $('go').disabled = false; return; }
    me = p; people.push(me); $('sheet').close(); refresh(); say(''); $('visit').hidden = true; await add(me); say(`No. ${me.no}, ${me.name}. It’s on the pole.`); offer();
  };
  $('sno').textContent = visit ? `Visitor No. ${visit.no}` : ''; refresh();
  const q = parseInt(params.get('no')), p = people.find(p => p.no === q);
  if (p) select(p); else if (failed) say('The signatures didn’t load. Reload to try again.'); else if (q) say(`No. ${q} isn’t on the pole yet. New signatures wait for Devank’s OK.`); else say('Drag to turn the pole and climb it.', true);
  return { select, focused: !!p };
}
