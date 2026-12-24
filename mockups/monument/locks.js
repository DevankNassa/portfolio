// The lock bridge: engraved padlocks on a bridge fence at sunset. The visitor's link is their key.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
import { stage, page, loadPeople, people, nextSlot, canvas, texture, drawSig, barcode, niceDate, engrave, GROOVE, rnd, clamp, mix, smooth, calm, $ } from './shared.js';

const W = 1.3, H = 1.08, D = .34, ROWS = 3, CX = 1.62, CY = 1.86;
const visit = await loadPeople(), st = await stage({ hdr: 'venice_sunset', blur: .07, light: 1.15, exposure: .95, bloom: .12, fov: 30, back: .42, turn: 2.2, lit: -2.2 });
const sun = new THREE.DirectionalLight(0xffc48a, 2.2); st.scene.add(sun, sun.target);
const wireM = new THREE.MeshStandardMaterial({ color: 0x5d6368, metalness: 1, roughness: .42 }), paint = new THREE.MeshStandardMaterial({ color: 0x26392f, metalness: .4, roughness: .45 });
const place = s => { const c = Math.floor(s / ROWS), side = c % 2 ? 1 : -1, x = side * Math.ceil(c / 2) * CX, r = [1, 0, 2][s % ROWS]; return { x: x + (r % 2 ? CX * .5 : 0) + (rnd(s) - .5) * .16, y: 1.15 + r * CY + (rnd(s, 1) - .5) * .2, r: (rnd(s, 2) - .5) * .22 }; };
const reach = Math.ceil((people.length + 3) / ROWS / 2) * CX + 14;

{ // fence: diamond mesh, posts and a handrail
  const step = .62, n = Math.ceil(reach * 2 / step) + 14, len = 8.4, g = new THREE.CylinderGeometry(.026, .026, len, 8), a = new THREE.InstancedMesh(g, wireM, n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n * 2; i++) { const s = i % 2 ? 1 : -1; e.set(0, 0, s * .66); q.setFromEuler(e); m.compose(new THREE.Vector3((Math.floor(i / 2) - n / 2) * step, 3.05, s * .024), q, new THREE.Vector3(1, 1, 1)); a.setMatrixAt(i, m); } a.frustumCulled = false; st.scene.add(a);
  const bar = (y, r) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, reach * 2 + 20, 24), paint); b.rotation.z = Math.PI / 2; b.position.y = y; st.scene.add(b); }; bar(6.4, .2); bar(-.25, .1);
  for (let x = -Math.ceil(reach / 9.7) * 9.72 + 4.86; x < reach + 5; x += 9.72) { const b = new THREE.Mesh(new THREE.BoxGeometry(.26, 9, .3), paint); b.position.set(x, 2, -.24); st.scene.add(b); }
}
const metal = (color, o = {}) => ({ color, metalness: 1, roughness: .27, ...o });
const FIN = [metal(0xd9a441), metal(0xc9ced4), metal(0x2f62c9, { roughness: .22 }), metal(0xc92a2a, { roughness: .22 }), metal(0xb57bd6, { iridescence: 1, iridescenceIOR: 2.1, iridescenceThicknessRange: [260, 260], roughness: .16 }), metal(0xffc21f, { roughness: .12 }), metal(0xb8743c)];
const fin = p => p.blank ? 0 : p.sample ? [0, 1, 0, 2, 6, 3, 1, 4, 0, 5][p.no % 10] : [4, 5, 2][p.no % 3];
const bodies = FIN.map(f => new THREE.MeshPhysicalMaterial(f)), shackleM = new THREE.MeshStandardMaterial({ color: 0xe4e7ea, metalness: 1, roughness: .16 });
const bodyG = new RoundedBoxGeometry(W, H, D, 5, .1), faceG = new THREE.PlaneGeometry(W - .18, H - .18); faceG.setAttribute('aCut', faceG.attributes.uv.clone());
const path = new THREE.CurvePath(), v = (x, y) => new THREE.Vector3(x, y, 0); path.add(new THREE.LineCurve3(v(-.36, -.25), v(-.36, .32))); path.add(new THREE.CubicBezierCurve3(v(-.36, .32), v(-.36, .82), v(.36, .82), v(.36, .32))); path.add(new THREE.LineCurve3(v(.36, .32), v(.36, .05)));
const shackleG = new THREE.TubeGeometry(path, 60, .082, 14);

function cut(p, w, upto = 1, c = canvas(w, w * .8)) {
  const x = c.getContext('2d'); x.setTransform(w / 1000, 0, 0, w / 1000, 0, 0); x.fillStyle = 'rgb(128,0,0)'; x.fillRect(0, 0, 1000, 800);
  const words = (t, X, Y, f, al, max) => { x.font = f; x.textAlign = al; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (const [lw, g] of [[7, 116], [1, 30]]) { x.lineWidth = lw; x.strokeStyle = x.fillStyle = `rgb(${g},0,0)`; x.strokeText(t, X, Y, max); if (lw === 1) x.fillText(t, X, Y, max); } };
  for (const [lw, g] of [[9, 108], [4, 60]]) { x.lineWidth = lw; x.strokeStyle = `rgb(${g},0,0)`; x.beginPath(); x.roundRect(22, 22, 956, 756, 40); x.stroke(); }
  words(`No. ${p.no}`, 62, 98, '700 110px Barlow', 'left', 560);
  if (p.blank) { words('Open. Sign it.', 500, 420, '700 120px Barlow', 'center', 860); return c; }
  words(niceDate(p.date), 938, 100, '700 62px Barlow', 'right', 400);
  drawSig(x, p, 70, 185, 860, 365, GROOVE(17, .5), upto);
  if (upto === 1) { x.fillStyle = 'rgb(34,0,0)'; barcode(x, p.no, 62, 610, 470, 110); words(p.name.toUpperCase(), 938, 668, '700 92px Barlow', 'right', 370); }
  return c;
}
const items = [], make = (p, w = 512) => { const o = { p, ...place(p.slot), w, sw: 0, vs: 0, open: p.blank ? 1 : 0 }; items.push(o); return o; };
function face(o) { const f = new THREE.Mesh(faceG, engrave(new THREE.MeshPhysicalMaterial({ ...FIN[fin(o.p)] }), o.tex, { depth: 2.4, dark: .13, texel: 1.4 / o.w, aspect: 1.25 })); f.material.customProgramCacheKey = () => 'lockface'; f.position.z = D / 2 + .002; return f; }
function ensure(o) {
  if (o.g) return; const g = o.g = new THREE.Group(); g.position.set(o.x, o.y + 1.0, .06 + (o.p.slot % 2) * .02); // hangs from the top of the shackle
  o.tex = texture(o.c = cut(o.p, o.w)); o.b = new THREE.Mesh(bodyG, bodies[fin(o.p)]); o.b.position.set(0, -1.18, .1); o.f = face(o); o.b.add(o.f);
  o.s = new THREE.Mesh(shackleG, shackleM); o.s.position.set(0, .4, 0); o.b.add(o.s); g.add(o.b); st.scene.add(g);
}
people.forEach(p => make(p, p.sample ? 512 : 1024));
let blank = visit && !people.some(p => p.no === visit.no && !p.sample) ? make({ no: visit.no, slot: nextSlot, blank: true }, 1024) : null;

const cam = { x: 0, y: 3, vx: 0, vy: 0, to: null, z: 11, zoom: 0 };
st.resize = a => { cam.z = a < 1 ? Math.min(3.9 / (2 * Math.tan(Math.PI / 12) * a), 14.5) : 11.5; };
st.drag = (dx, dy, wheel) => { cam.to = null; cam.vx = (wheel ? -(dx + dy) : -dx) * .55; cam.vy = wheel ? 0 : dy * .3; };
const goTo = o => { cam.to = { x: o.x, y: o.y - (innerWidth < 760 ? .7 : 0) }; };
st.tap = ray => { const bs = items.filter(o => o.g?.visible), h = ray.intersectObjects(bs.map(o => o.b), true)[0]; if (!h) return; const o = bs.find(o => o.b === h.object || o.b === h.object.parent); o.vs += 2.2; o.p.blank ? $('main').click() : ui.select(o.p); };
const show = p => { const o = items.find(o => o.p === p); goTo(o); o.vs += 1.5; };
const add = p => new Promise(done => { const o = blank; blank = null; ensure(o); o.p = p; o.b.remove(o.f); cut(p, o.w, .001, o.c); o.tex.needsUpdate = true; o.b.material = bodies[fin(p)]; o.f = face(o); o.b.add(o.f); goTo(o); o.sign = calm ? 99 : 0; o.done = done; });
let time = 0, lastV = 0;
st.frame = dt => {
  time += dt; const px = cam.x;
  if (cam.to) { const k = calm ? 1 : 1 - Math.exp(-dt * 3.8); cam.x = mix(cam.x, cam.to.x, k); cam.y = mix(cam.y, cam.to.y, k); cam.zoom = mix(cam.zoom, 1, k); }
  else { cam.x += cam.vx * dt * cam.z * .022; cam.y += cam.vy * dt * cam.z * .022; const f = Math.exp(-dt * 5); cam.vx *= f; cam.vy *= f; cam.zoom = mix(cam.zoom, 0, 1 - Math.exp(-dt * 3)); }
  cam.x = clamp(cam.x, -reach + 9, reach - 9); cam.y = clamp(cam.y, 1.2, 4.9);
  const z = cam.z * (1 - .38 * cam.zoom), sway = calm ? 0 : Math.sin(time * .45) * .35 + st.px * .5;
  st.cam.position.set(cam.x + sway, cam.y + .1, z); st.cam.lookAt(cam.x, cam.y, 0); sun.target.position.set(cam.x, cam.y, 0); sun.position.set(cam.x - 5 + sway * 3, cam.y + 4, 7); sun.target.updateMatrixWorld();
  const vel = dt ? (cam.x - px) / dt : 0, push = calm ? 0 : clamp(vel - lastV, -3, 3); lastV = vel; let made = 0;
  for (const o of items) {
    const near = Math.abs(o.x - cam.x) < cam.z * .27 * Math.max(st.cam.aspect, .7) + 2; if (near && !o.g && made < 3) { ensure(o); made++; } if (!o.g) continue; o.g.visible = near;
    if (o.sign !== undefined) {
      o.sign += dt; const t = o.sign - .8, k = clamp(t / 2.2, 0, 1); if (t > 0 && !o.cutDone) { cut(o.p, o.w, Math.max(k, .001), o.c); o.tex.needsUpdate = true; if (k === 1) o.cutDone = true; }
      const was = o.open; o.open = 1 - smooth((t - 2.6) / .16); if (was > .05 && o.open <= .05) o.vs += 3.4; if (t > 3.6 && o.done) { o.done(); o.done = null; delete o.sign; }
    }
    o.vs += (-o.sw * 46 - o.vs * 2.4) * dt - push * .05 * (.6 + rnd(o.p.slot, 4)); o.sw += o.vs * dt; o.g.rotation.z = o.r + o.sw * .5; o.g.rotation.x = o.sw * .12;
    o.s.position.y = .4 + o.open * .3; o.s.rotation.y = o.open * .75;
  }
};
const ui = page({ visit, show, add, ink: [[17, 'rgba(255,246,205,.75)', 3, 3], [14, '#3b2504']], words: { go: 'Lock it on', up: 'It’s locked on. Your link is the key.', hello: 'Drag to walk along the bridge. Tap a lock to see whose it is.' } });
if (!new URLSearchParams(location.search).get('no') && blank) { cam.x = clamp(blank.x * .55, -3, 3); }
st.go();
