// The signature wall: a street pole at sunset where every visitor can leave a shiny sticker.
import * as THREE from 'three';
import { stickerMaterial } from '../materials.js';
import { makeArt } from '../art.js';
import { STICKERS } from '../data.js';
import { countVisit } from '../counter.js';
import { signed, mySignature, packSig } from '../store.js';
import { drawFace, loadSkins, material as foil, readLook } from './face.js';
import { stage, page, photo, texture, rnd, clamp, mix, smooth, calm, $ } from './kit.js';

const R = 1.3, SW = 1.5, SH = 1, ROW = .93, PER = 5;
const [visit, up, st] = await Promise.all([countVisit(), signed().catch(() => null), stage({ sky: 'sky', lamp: 'light', blur: .07, light: .42, back: .42, exposure: 1, bloom: .14, turn: 2.2, lit: 1.57 }), loadSkins(),
  ...['700 40px Barlow', '400 40px Dela', '600 40px Figtree', '400 40px Marker', '400 40px Caprasimo', '400 40px Knewave'].map(f => document.fonts.load(f).catch(() => {}))]);
/* who's on it: my five project stickers first, then visitors in the order they were approved */
const FIRST = 5, people = up || [], own = mySignature(), nextSlot = FIRST + people.reduce((m, p) => Math.max(m, p.spot), 0);
people.forEach(p => { p.slot = FIRST + Math.max(p.spot, 1) - 1; });
let mine = people.find(p => p.no === (own?.no ?? visit?.no)) || null;
if (own) { // show my own latest version, even while a change waits for approval
  const same = mine && ['name', 'look'].every(k => mine[k] === own[k]) && packSig(mine.sig) === packSig(own.sig);
  if (!same) { own.slot = mine ? mine.slot : nextSlot; if (mine) people.splice(people.indexOf(mine), 1); people.push(own); mine = own; }
}
people.forEach(p => { p.look = readLook(p.look, p.no); });
const key = new THREE.DirectionalLight(0xfff0dc, 1.15); key.position.set(-4, 5, 7); st.scene.add(key);
const pole = new THREE.Group(); st.scene.add(pole);
const rep = [2, 16], body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 60, 96, 1, true), new THREE.MeshStandardMaterial({ map: photo('green_metal_rust', 'diff', rep), normalMap: photo('green_metal_rust', 'nor_gl', rep), roughnessMap: photo('green_metal_rust', 'rough', rep), metalness: .35 }));
body.position.y = 20; pole.add(body);
const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 1, roughness: .32 });
for (const y of [-1.35, 13.2, 27.5]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(R + .035, R + .035, .2, 96, 1, false), steel); b.position.y = y; pole.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .5, 6), steel); c.rotation.z = Math.PI / 2; c.position.set(.2, y, R + .1); pole.add(c); }

{ // the bridge behind it: diamond mesh, posts and a handrail
  const wire = new THREE.MeshStandardMaterial({ color: 0x5d6368, metalness: 1, roughness: .42 }), paint = new THREE.MeshStandardMaterial({ color: 0x26392f, metalness: .4, roughness: .45 }), Z = -2.6, L = 26, lo = -3.4, hi = 3.1;
  const step = .62, n = Math.ceil(L * 2 / step), g = new THREE.CylinderGeometry(.024, .024, (hi - lo) / Math.cos(.66), 6), a = new THREE.InstancedMesh(g, wire, n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n * 2; i++) { const s = i % 2 ? 1 : -1; q.setFromEuler(new THREE.Euler(0, 0, s * .66)); a.setMatrixAt(i, m.compose(new THREE.Vector3((Math.floor(i / 2) - n / 2) * step, (hi + lo) / 2, Z + s * .022), q, new THREE.Vector3(1, 1, 1))); } a.frustumCulled = false; st.scene.add(a);
  for (const [y, r] of [[hi + .1, .17], [lo, .1]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L * 2, 20), paint); b.rotation.z = Math.PI / 2; b.position.set(0, y, Z); st.scene.add(b); }
  for (const x of [-15, -5, 5, 15]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.24, 12, .26), paint); b.position.set(x, hi - 5.9, Z - .2); st.scene.add(b); }
}
/* each sticker's place comes only from its order of signing, so it never has to be stored */
const place = s => ({ a: ((s % PER) - 1) * Math.PI * 2 / PER + Math.floor(s / PER) * .55 + (rnd(s) - .5) * .2, y: Math.floor(s / PER) * ROW + (rnd(s, 1) - .5) * .22, r: (rnd(s, 2) - .5) * .3 });
const kind = p => p.blank ? 'paper' : p.kind || foil(p.look);
const mineArt = makeArt(), projects = STICKERS.map((d, i) => ({ project: d.id, kind: d.kind, name: d.name, link: d.link.replace(/^\.\.\//, '/'), go: d.go, slot: [0, 1, 2, 4, 3][i] }));
function art(p, w) {
  if (p.project) { const a = mineArt[p.project], t = {}; for (const k in a) t[k] = texture(a[k], !k.startsWith('data')); return t; }
  const f = drawFace(p.blank ? { ...p, look: { d: 'plain', c: p.no % 7, p: 0 } } : p, w); return { color: texture(f.c, true), data: texture(f.d) };
}
const PS = 1.5, geo = new THREE.PlaneGeometry(SW, SH, 28, 16), square = new THREE.PlaneGeometry(PS, PS, 28, 28);
function material(p, w) {
  const m = stickerMaterial(kind(p), art(p, w), p.project ? [PS, PS] : [SW, SH]), base = m.onBeforeCompile; m.userData.u.uCurl.value = .2;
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
  const at = place(p.slot), o = { p, ...at, y: p.project ? at.y - .32 : at.y, mesh: null, w, t: -1, lift: p.blank ? .045 : p.slot * .00025 + .004 };
  items.push(o); return o;
}
const ensure = o => { if (o.mesh) return; o.mesh = new THREE.Mesh(o.p.project ? square : geo, material(o.draft || o.p, o.w)); o.mesh.rotation.y = o.a; o.mesh.position.y = o.y; o.mesh.frustumCulled = false; pole.add(o.mesh); };
const drop = o => { if (!o.mesh) return; const m = o.mesh.material; m.userData.u.uData.value.dispose(); m.map.dispose(); m.dispose(); pole.remove(o.mesh); o.mesh = null; };
[...projects, ...people].forEach(p => make(p, p === mine ? 1024 : 512));
let blank = visit && !mine ? make({ no: visit.no, slot: nextSlot, blank: true }, 768) : null;

/* moving round and up the pole */
const cam = { rot: -.35, y: .95, vr: 0, vy: 0, to: null, z: 8 }, top = Math.max(...items.map(o => o.y));
const lim = y => clamp(y, -.4, Math.max(top, 1) + .6);
st.resize = a => { cam.z = a < 1 ? 3.15 / (Math.tan(Math.PI / 12) * 2 * a) + R : 8.2; };
st.drag = (dx, dy, wheel) => { cam.to = null; cam.vr = dx * .3; cam.vy = dy * (wheel ? .16 : .32); };
const goTo = o => { const turn = Math.PI * 2, r = -o.a; cam.to = { rot: r + Math.round((cam.rot - r) / turn) * turn, y: o.y - (innerWidth < 760 ? 1.15 : 0) }; };
st.tap = ray => { const h = ray.intersectObject(body)[0]; if (!h) return; const q = pole.worldToLocal(h.point.clone()), a = Math.atan2(q.x, q.z);
  const hit = items.filter(o => { let d = a - o.a; d -= Math.round(d / 6.2832) * 6.2832; return Math.abs(d * R) < SW * .48 && Math.abs(q.y - o.y) < (o.p.project ? PS : SH) * .48; }).sort((m, n) => n.lift - m.lift)[0];
  if (hit) hit.p.blank ? $('main').click() : ui.select(hit.p); };
let topLift = .05;
const show = p => { const o = items.find(o => o.p === p); o.lift = topLift += .0004; goTo(o); o.shine = 1; };
const add = (p, old) => new Promise(done => { // old: the sticker this one replaces
  const was = blank || items.find(o => o.p === old); blank = null; p.slot = old ? old.slot : nextSlot;
  const o = make(p, 1024); if (was) setTimeout(() => { drop(was); items.splice(items.indexOf(was), 1); }, 900);
  o.lift = topLift += .02; ensure(o); o.t = calm ? 9 : 0; o.mesh.visible = calm; goTo(o); o.done = done; });
/* while someone designs their sticker, their spot on the pole shows it live; null puts it back */
let side = 0, aside = 0;
const preview = p => {
  const o = blank || items.find(o => o.p.no === visit?.no && !o.p.project) || items.find(o => o.p === mine); side = p && innerWidth > 900 ? 1 : 0; if (!o) return;
  if (!p && !o.draft) return; const before = o.mesh; o.draft = p && { ...p, slot: o.p.slot }; const m = material(o.draft || o.p, o.w);
  if (before) { const old = before.material; before.material = m; old.userData.u.uData.value.dispose(); old.map.dispose(); old.dispose(); }
  if (p) { o.lift = topLift += .0004; goTo(o); }
};

let time = 0;
st.frame = dt => {
  time += dt;
  if (cam.to) { const k = calm ? 1 : 1 - Math.exp(-dt * 4.5); cam.rot = mix(cam.rot, cam.to.rot, k); cam.y = mix(cam.y, lim(cam.to.y), k); }
  else { cam.rot += cam.vr * dt; cam.y = lim(cam.y + cam.vy * dt); const f = Math.exp(-dt * 5); cam.vr *= f; cam.vy *= f; }
  pole.rotation.y = cam.rot + (calm ? 0 : Math.sin(time * .5) * .07 + st.px * .05);
  aside = mix(aside, side, calm ? 1 : 1 - Math.exp(-dt * 5)); const sx = aside * 1.55; st.cam.position.set(sx, cam.y + .15, cam.z - aside * 1.2); st.cam.lookAt(sx, cam.y, 0); key.position.y = cam.y + 5; key.target.position.y = cam.y; key.target.updateMatrixWorld();
  let made = 0;
  for (const o of items) {
    const near = Math.abs(o.y - cam.y) < cam.z * .3 + 1.5; if (near && !o.mesh && made < 3) { ensure(o); made++; }
    if (!o.mesh) continue; if (o.t < 0) o.mesh.visible = near;
    let out = 0, peel = 0;
    if (o.t >= 0) { o.t += dt; const t = o.t - .7; o.mesh.visible = t > 0; out = 1.6 * (1 - smooth(t / .55)); peel = .75 * (1 - smooth((t - .25) / .6)); if (t > 1.2 && o.done) { o.done(); o.done = null; o.t = -1; } }
    const s = o.lift + out; o.mesh.position.set(Math.sin(o.a) * s, o.y, Math.cos(o.a) * s); o.mesh.material.userData.u.uPeel.value = peel;
  }
};
const ui = page({ visit, people, failed: !up, mine, show, add, preview });
if (!ui.focused) { const o = blank || items.find(o => o.p === mine); if (o) { cam.rot = -o.a + .35; cam.y = lim(o.y - .55); } }
st.go();
