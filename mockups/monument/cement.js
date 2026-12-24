// The wet cement: visitors sign paving slabs, like the forecourt of the Chinese Theatre in Hollywood.
import * as THREE from 'three';
import { stage, page, loadPeople, people, nextSlot, photo, canvas, texture, drawSig, barcode, niceDate, engrave, GROOVE, clamp, mix, smooth, calm, $ } from './shared.js';

const W = 3, H = 2, GAP = .07, COLS = [0, -1, 1, 2, -2];
const visit = await loadPeople(), st = await stage({ hdr: 'palermo_square', blur: 0, light: 1.25, exposure: 1.1, bloom: .22, fov: 32, turn: 1.2 });
const sun = new THREE.DirectionalLight(0xffe2b8, 11); st.scene.add(sun, sun.target);
const maps = { map: photo('scuffed_cement', 'diff', [1, 1]), normalMap: photo('scuffed_cement', 'nor_gl', [1, 1]), roughnessMap: photo('scuffed_cement', 'rough', [1, 1]) };
const dirt = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 1 })); dirt.rotation.x = -Math.PI / 2; dirt.position.y = -.02; st.scene.add(dirt);
const place = s => ({ x: COLS[s % 5] * (W + GAP), z: -Math.floor(s / 5) * (H + GAP) });
const INLAY = ['#f2b64a', null, '#e58a5a', '#ffe9cc', null], inlay = p => p.sample ? INLAY[p.no % 5] : ['#f2b64a', '#ffe9cc', '#e58a5a'][p.no % 3];

function cut(p, w, upto = 1, c = canvas(w, w * H / W)) {
  const x = c.getContext('2d'); x.setTransform(w / 900, 0, 0, w / 900, 0, 0); x.fillStyle = 'rgb(128,0,0)'; x.fillRect(0, 0, 900, 600);
  for (let i = 0; i < 9; i++) { x.strokeStyle = `rgb(${128 - (9 - i) * 0 - Math.round((1 - i / 9) ** 2 * 110)},0,0)`; x.lineWidth = 2.4; x.strokeRect(1 + i * 2, 1 + i * 2, 898 - i * 4, 598 - i * 4); }
  for (const [lw, g] of [[7, 146], [4, 92], [2, 70]]) { x.lineWidth = lw; x.strokeStyle = `rgb(${g},0,0)`; x.strokeRect(38, 38, 824, 524); } // the line left by the edging tool
  if (!p) return c;
  drawSig(x, p, 95, 80, 710, 330, GROOVE(13), upto);
  if (upto === 1) { x.textBaseline = 'middle'; x.font = '700 54px Barlow'; x.lineJoin = 'round'; for (const [lw, g] of [[9, 142], [5, 112], [1, 46]]) { x.strokeStyle = x.fillStyle = `rgb(${g},0,0)`; x.lineWidth = lw; x.strokeText(p.name.toUpperCase(), 80, 486, 430); if (lw === 1) x.fillText(p.name.toUpperCase(), 80, 486, 430); } }
  return c;
}
function plate(p) { // brass tag set into the corner
  const c = canvas(384, 176), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 384, 176); g.addColorStop(0, '#e6bd62'); g.addColorStop(1, '#c9973a'); x.fillStyle = g; x.fillRect(0, 0, 384, 176);
  x.fillStyle = '#2c1a04'; x.textBaseline = 'middle'; x.font = '700 62px Barlow'; x.fillText(`No. ${p.no}`, 26, 48); x.textAlign = 'right'; x.font = '700 32px Barlow'; x.fillText(niceDate(p.date), 360, 50); barcode(x, p.no, 26, 92, 332, 58);
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.02, .47, .04), new THREE.MeshStandardMaterial({ map: texture(c, true), metalness: .9, roughness: .34 })); m.position.set(.82, -.62, .0); return m;
}
function slab(x, z, tex, w, metal) {
  const g = new THREE.PlaneGeometry(W, H), uv = g.attributes.uv; g.setAttribute('aCut', uv.clone());
  for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * .75 + x * .37, uv.getY(i) * .5 + z * .61);
  const m = new THREE.Mesh(g, engrave(new THREE.MeshStandardMaterial({ ...maps, color: 0xd9d4cc }), tex, { depth: 3.4, dark: .5, texel: 1.5 / w, inlay: metal })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); st.scene.add(m); return m;
}
const plain = texture(cut(null, 900)), items = [], used = new Set(), rows = Math.ceil((people.length + 1) / 5);
const make = (p, w = 640) => { const o = { p, ...place(p.slot), w }; items.push(o); used.add(p.slot); return o; };
const ensure = o => { if (o.mesh) return; o.tex = texture(o.c = cut(o.p.blank ? null : o.p, o.w)); o.mesh = slab(o.x, o.z, o.tex, o.w, o.p.blank ? null : inlay(o.p)); if (o.p.blank) o.mesh.material.userData.u.uWet.value = 1; else { o.tag = plate(o.p); o.mesh.add(o.tag); } };
people.forEach(p => make(p, p.sample ? 640 : 1200));
let blank = visit && !people.some(p => p.no === visit.no && !p.sample) ? make({ no: visit.no, slot: nextSlot, blank: true }, 1200) : null;
for (let s = 0; s < (rows + 7) * 5; s++) if (!used.has(s)) { const q = place(s); slab(q.x, q.z, plain, 900); } // slabs nobody has signed yet
for (let r = 1; r < 4; r++) for (const c of COLS) slab(c * (W + GAP), r * (H + GAP), plain, 900);
for (let r = -3; r < rows + 7; r++) for (const c of [-4, -3, 3, 4]) slab(c * (W + GAP), -r * (H + GAP), plain, 900);

const cam = { x: 0, z: -1, vx: 0, vz: 0, to: null, h: 6 };
st.resize = a => { cam.h = a < 1 ? Math.min(3.5 / (2 * Math.tan(Math.PI * 16 / 180) * a), 12.5) : 6.6; };
st.drag = (dx, dy) => { cam.to = null; cam.vx = -dx * .55; cam.vz = -dy * .75; };
const goTo = o => { cam.to = innerWidth < 760 ? { x: o.x, z: o.z + .9 } : { x: o.x + .5, z: o.z + .25 }; };
st.tap = ray => { const h = ray.intersectObject(dirt)[0]; if (!h) return; const o = items.find(o => Math.abs(h.point.x - o.x) < W / 2 && Math.abs(h.point.z - o.z) < H / 2); if (o) o.p.blank ? $('main').click() : ui.select(o.p); };
const show = p => goTo(items.find(o => o.p === p));
const add = p => new Promise(done => { // the wet slab gets written on, then dries and the metal is poured in
  const o = blank; blank = null; ensure(o); o.p = p; const m = inlay(p), u = o.mesh.material.userData.u; u.uMetal.value.set(m); goTo(o); o.sign = calm ? 99 : 0; o.done = done; });
let time = 0;
st.frame = dt => {
  time += dt;
  if (cam.to) { const k = calm ? 1 : 1 - Math.exp(-dt * 3.6); cam.x = mix(cam.x, cam.to.x, k); cam.z = mix(cam.z, cam.to.z, k); }
  else { cam.x += cam.vx * dt * .1 * cam.h / 6; cam.z += cam.vz * dt * .1 * cam.h / 6; const f = Math.exp(-dt * 5); cam.vx *= f; cam.vz *= f; }
  cam.x = clamp(cam.x, -6.2, 6.2); cam.z = clamp(cam.z, -(rows + 1) * (H + GAP), 1.4);
  const sway = calm ? 0 : Math.sin(time * .4) * .18 + st.px * .25;
  st.cam.position.set(cam.x + sway, cam.h * .9, cam.z + cam.h * .52); st.cam.lookAt(cam.x, 0, cam.z);
  sun.target.position.set(cam.x, 0, cam.z); sun.position.set(cam.x - 8 + sway * 4, 3.1, cam.z - 5); sun.target.updateMatrixWorld();
  let made = 0;
  for (const o of items) {
    const near = Math.abs(o.z - cam.z) < cam.h + 3; if (near && !o.mesh && made < 2) { ensure(o); made++; } if (o.mesh) o.mesh.visible = near;
    if (o.sign === undefined) continue; o.sign += dt; const t = o.sign - .9, u = o.mesh.material.userData.u;
    if (t > 0 && !o.cutDone) { const k = clamp(t / 2.4, 0, 1); cut(o.p, o.w, k, o.c); o.tex.needsUpdate = true; if (k === 1) { o.cutDone = true; o.tag = plate(o.p); o.tag.position.z = -.1; o.mesh.add(o.tag); } }
    if (o.tag) o.tag.position.z = mix(-.05, 0, smooth((t - 2.5) / .5));
    u.uInlay.value = smooth((t - 3) / 1.1); u.uWet.value = 1 - smooth((t - 3) / 2.6);
    if (t > 4.2 && o.done) { o.done(); o.done = null; } if (t > 6) delete o.sign;
  }
};
const ui = page({ visit, show, add, ink: [[30, 'rgba(255,240,220,.28)', 3, 4], [22, '#2a211a'], [12, '#17110d', -2, -2]], words: { go: 'Leave it in the cement', up: 'It’s set for good.', hello: 'Drag to walk along the slabs. The dark one is still wet.' } });
if (!new URLSearchParams(location.search).get('no') && blank) { cam.x = blank.x * .5; cam.z = blank.z + .9; }
st.go();
