// The sticker pole: every visitor gets a shiny slap on a painted street pole.
import * as THREE from 'three';
import { stickerMaterial } from '../../card/materials.js';
import { stage, page, loadPeople, people, nextSlot, photo, canvas, texture, drawSig, barcode, no6, niceDate, rnd, clamp, mix, smooth, calm, $ } from './shared.js';

const R = 1.3, SW = 1.5, SH = 1, ROW = .93, PER = 5;
const visit = await loadPeople(), st = await stage({ hdr: 'vignaioli_night', blur: .06, light: .42, back: .3, exposure: 1, bloom: .16, turn: 1.57 });
const key = new THREE.DirectionalLight(0xfff0dc, 1.1); key.position.set(-4, 5, 7); st.scene.add(key);
const pole = new THREE.Group(); st.scene.add(pole);
const rep = [2, 16], body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 60, 96, 1, true), new THREE.MeshStandardMaterial({ map: photo('green_metal_rust', 'diff', rep), normalMap: photo('green_metal_rust', 'nor_gl', rep), roughnessMap: photo('green_metal_rust', 'rough', rep), metalness: .35 }));
body.position.y = 20; pole.add(body);
const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: .32 });
for (const y of [-1.35, 13.2, 27.5]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(R + .035, R + .035, .2, 96, 1, false), steel); b.position.y = y; pole.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 6), steel); c.rotation.z = Math.PI / 2; c.position.set(.2, y, R + .1); pole.add(c); }

/* each sticker's place comes only from its order of signing, so it never has to be stored */
const place = s => ({ a: ((s % PER) - 1) * Math.PI * 2 / PER + Math.floor(s / PER) * .55 + (rnd(s) - .5) * .2, y: Math.floor(s / PER) * ROW + (rnd(s, 1) - .5) * .22, r: (rnd(s, 2) - .5) * .3 });
const KIND = ['holo', 'glitter', 'gold', 'holo', 'paper', 'glitter', 'paper'], kind = p => p.blank ? 'paper' : p.sample ? KIND[p.no % 7] : ['holo', 'gold', 'glitter'][p.no % 3];
const INK = ['#e8261c', '#1746d1', '#ffd21f', '#0f8a4b', '#ff5fa8', '#111111', '#ff7a18'];

function art(p, w) {
  const h = w * SH / SW, c = canvas(w, h), d = canvas(w, h), x = c.getContext('2d'), y = d.getContext('2d'), k = kind(p), s = w / 768, col = INK[p.no % 7], light = '#ffd21f' === col;
  for (const q of [x, y]) q.scale(s, s);
  const box = (q, m, r) => { q.beginPath(); q.roundRect(m, m, 768 - 2 * m, 512 - 2 * m, r); };
  x.fillStyle = '#fbf9f3'; box(x, 6, 34); x.fill();
  x.save(); box(x, 24, 20); x.clip();
  const g = x.createLinearGradient(0, 0, 768, 512);
  if (k === 'gold') { g.addColorStop(0, '#f1bd45'); g.addColorStop(1, '#d99a22'); } else if (k === 'holo') { g.addColorStop(0, '#cfd6e4'); g.addColorStop(1, '#aab4c8'); } else { g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#fffdf6'); }
  x.fillStyle = g; x.fillRect(0, 0, 768, 512);
  if (k === 'glitter') { x.fillStyle = col; x.fillRect(0, 0, 768, 512); x.fillStyle = '#fffdf6'; x.fillRect(24, 128, 720, 236); }
  x.fillStyle = k === 'gold' ? '#7a1206' : col; if (k !== 'glitter') x.fillRect(0, 0, 768, 122);
  x.fillStyle = light && k !== 'gold' ? '#111' : '#fff'; x.textBaseline = 'middle'; x.font = '700 84px Barlow'; x.textAlign = 'left'; x.fillText('VISITOR', 52, 78);
  x.textAlign = 'right'; x.font = '400 66px Dela'; x.fillText(p.no, 714, 74);
  const low = k === 'glitter' && !light ? '#fff' : '#111'; x.fillStyle = low;
  if (p.blank) { x.fillStyle = '#4c4c4c'; x.textAlign = 'center'; x.font = '700 58px Barlow'; x.fillText('This one’s yours', 384, 250); }
  else { barcode(x, p.no, 52, 388, 300, 66); x.textAlign = 'right'; x.font = '700 40px Barlow'; x.fillText(p.name.toUpperCase(), 716, 402, 340); x.font = '600 26px Figtree'; x.fillText(niceDate(p.date), 716, 440); drawSig(x, p, 60, 142, 648, 212, [[13, '#141414']]); }
  x.restore();
  // foil mask in blue, height in green, groove direction in red
  y.fillStyle = 'rgb(0,60,0)'; y.fillRect(0, 0, 768, 512);
  if (k !== 'paper') {
    y.save(); box(y, 24, 20); y.clip(); const f = y.createLinearGradient(0, 0, 768, 300); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgb(${20 + (i % 2 ? 190 : 0)},120,255)`);
    y.fillStyle = f; y.fillRect(0, 0, 768, 512);
    y.fillStyle = 'rgb(0,60,0)'; if (k === 'glitter') y.fillRect(24, 128, 720, 236); if (k === 'gold') y.fillRect(0, 0, 768, 122);
    if (k !== 'glitter') { y.fillStyle = 'rgb(0,90,0)'; barcode(y, p.no, 52, 388, 300, 66); drawSig(y, p, 60, 142, 648, 212, [[13, 'rgb(0,200,0)']]); }
    y.restore();
  }
  return { color: texture(c, true), data: texture(d) };
}
const geo = new THREE.PlaneGeometry(SW, SH, 28, 16);
function material(p, w) {
  const m = stickerMaterial(kind(p), art(p, w), [SW, SH]), base = m.onBeforeCompile; m.userData.u.uCurl.value = .2;
  m.customProgramCacheKey = () => 'pole-' + kind(p);
  m.onBeforeCompile = s => { base(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvec3 bend(vec3 v,float a){ return vec3(v.x*cos(a)+v.z*sin(a),v.y,-v.x*sin(a)+v.z*cos(a)); }`)
      .replace('peel(pP,objectNormal,pT,pB);', `peel(pP,objectNormal,pT,pB); { mat3 q=mat3(modelMatrix[0].xyz,modelMatrix[1].xyz,modelMatrix[2].xyz); float t=TILT_, c=cos(t), n=sin(t); mat2 tl=mat2(c,n,-n,c); pP.xy=tl*pP.xy; objectNormal.xy=tl*objectNormal.xy; pT.xy=tl*pT.xy; pB.xy=tl*pB.xy;
        float a=pP.x/${R.toFixed(3)}, r=${R.toFixed(3)}+pP.z; pP=vec3(r*sin(a),pP.y,r*cos(a)); objectNormal=bend(objectNormal,a); pT=bend(pT,a); pB=bend(pB,a); }`.replace('mat3 q=mat3(modelMatrix[0].xyz,modelMatrix[1].xyz,modelMatrix[2].xyz); ', '').replace('TILT_', 'uTilt'))
      .replace('uniform float uPeel', 'uniform float uTilt; uniform float uPeel');
    s.fragmentShader = s.fragmentShader.replace('ivec2(vMapUv*1023.)', 'ivec2(vMapUv*vec2(textureSize(uData,0)-1))'); };
  m.userData.u.uTilt = { value: place(p.slot).r }; return m;
}
const items = [];
function make(p, w = 512) {
  const at = place(p.slot), o = { p, ...at, mesh: null, w, t: -1, lift: p.blank ? .045 : p.slot * .00025 + .004 };
  items.push(o); return o;
}
const ensure = o => { if (o.mesh) return; o.mesh = new THREE.Mesh(geo, material(o.p, o.w)); o.mesh.rotation.y = o.a; o.mesh.position.y = o.y; o.mesh.frustumCulled = false; pole.add(o.mesh); };
people.forEach(p => make(p, p.sample ? 512 : 1024));
let blank = visit && !people.some(p => p.no === visit.no && !p.sample) ? make({ no: visit.no, slot: nextSlot, blank: true }, 768) : null;

/* moving round and up the pole */
const cam = { rot: -.35, y: .95, vr: 0, vy: 0, to: null, z: 8 }, top = Math.max(...items.map(o => o.y));
const lim = y => clamp(y, .2, top + .6);
st.resize = a => { cam.z = a < 1 ? 3.15 / (Math.tan(Math.PI / 12) * 2 * a) + R : 8.2; };
st.drag = (dx, dy, wheel) => { cam.to = null; cam.vr = dx * .3; cam.vy = dy * (wheel ? .16 : .32); };
const goTo = o => { const turn = Math.PI * 2, r = -o.a; cam.to = { rot: r + Math.round((cam.rot - r) / turn) * turn, y: o.y - (innerWidth < 760 ? .5 : 0) }; };
st.tap = ray => { const h = ray.intersectObject(body)[0]; if (!h) return; const q = pole.worldToLocal(h.point.clone()), a = Math.atan2(q.x, q.z);
  const hit = items.filter(o => { let d = a - o.a; d -= Math.round(d / 6.2832) * 6.2832; return Math.abs(d * R) < SW * .48 && Math.abs(q.y - o.y) < SH * .48; }).sort((m, n) => n.lift - m.lift)[0];
  if (hit) hit.p.blank ? $('main').click() : ui.select(hit.p); };
let topLift = .05;
const show = p => { const o = items.find(o => o.p === p); o.lift = topLift += .0004; goTo(o); o.shine = 1; };
const add = p => new Promise(done => { const o = make(p, 1024); if (blank) { const b = blank; setTimeout(() => { if (b.mesh) b.mesh.visible = false; items.splice(items.indexOf(b), 1); }, 900); blank = null; } o.lift = topLift += .0004; ensure(o); o.t = calm ? 9 : 0; o.mesh.visible = calm; goTo(o); o.done = done; });

let time = 0;
st.frame = dt => {
  time += dt;
  if (cam.to) { const k = calm ? 1 : 1 - Math.exp(-dt * 4.5); cam.rot = mix(cam.rot, cam.to.rot, k); cam.y = mix(cam.y, lim(cam.to.y), k); }
  else { cam.rot += cam.vr * dt; cam.y = lim(cam.y + cam.vy * dt); const f = Math.exp(-dt * 5); cam.vr *= f; cam.vy *= f; }
  pole.rotation.y = cam.rot + (calm ? 0 : Math.sin(time * .5) * .07 + st.px * .05);
  st.cam.position.set(0, cam.y + .15, cam.z); st.cam.lookAt(0, cam.y, 0); key.position.y = cam.y + 5; key.target.position.y = cam.y; key.target.updateMatrixWorld();
  let made = 0;
  for (const o of items) {
    const near = Math.abs(o.y - cam.y) < cam.z * .3 + 1.5; if (near && !o.mesh && made < 3) { ensure(o); made++; }
    if (!o.mesh) continue; if (o.t < 0) o.mesh.visible = near;
    let out = 0, peel = 0;
    if (o.t >= 0) { o.t += dt; const t = o.t - .7; o.mesh.visible = t > 0; out = 1.6 * (1 - smooth(t / .55)); peel = .75 * (1 - smooth((t - .25) / .6)); if (t > 1.2 && o.done) { o.done(); o.done = null; o.t = -1; } }
    const s = o.lift + out; o.mesh.position.set(Math.sin(o.a) * s, o.y, Math.cos(o.a) * s); o.mesh.material.userData.u.uPeel.value = peel;
  }
};
const ui = page({ visit, show, add, ink: [[13, '#141414']], words: { go: 'Stick it on', up: 'It’s on the pole.', hello: 'Drag to turn the pole and climb it. Tap a sticker to see whose it is.' } });
if (!new URLSearchParams(location.search).get('no') && blank) { cam.rot = -blank.a + .35; cam.y = blank.y - .6; }
st.go();
