// The 3D room: Saanjh Homes' own bed model, placed in a lit bedroom.
import * as THREE from "three";
import { GLTFLoader } from "../vendor/three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../vendor/three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "../vendor/three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "../vendor/three/addons/environments/RoomEnvironment.js";

const MODEL_URL = new URL("../models/bed.glb", import.meta.url).href;
const PLAIN = "#f6f3ee";

const ROOM = { back: -1.24, left: -3.0, right: 3.4, front: 5.2, height: 2.95 };
const WIN = { z0: -0.2, z1: 1.55, y0: 0.78, y1: 2.42, depth: 0.2 };

export const LIGHTS = {
    morning: {
        skyTop: "#9cc3ec", skyBottom: "#f6efe4", glow: "#fff6e0", glowAmt: 0.35, sunUv: [0.7, 0.9],
        sun: "#fff2de", sunI: 2.7, sunPos: [-6.4, 7.0, 3.4],
        hemiSky: "#f1f4ff", hemiGround: "#d8c6ae", hemiI: 0.55,
        env: 0.5, exposure: 0.96, lamp: 0, motes: 0.22, ceiling: 0.32,
    },
    saanjh: {
        skyTop: "#4b4a86", skyBottom: "#ffa865", glow: "#ffd2a0", glowAmt: 1.0, sunUv: [0.38, 0.16],
        sun: "#ff9a55", sunI: 4.2, sunPos: [-7.5, 4.1, 3.0],
        hemiSky: "#ffcfae", hemiGround: "#6a4a3c", hemiI: 0.46,
        env: 0.36, exposure: 1.04, lamp: 0.45, motes: 0.75, ceiling: 0.16,
    },
    night: {
        skyTop: "#05081a", skyBottom: "#1b2552", glow: "#c9d6ff", glowAmt: 0.5, sunUv: [0.72, 0.78],
        sun: "#7f95ff", sunI: 0.32, sunPos: [-7, 5.5, 2.2],
        hemiSky: "#2e3866", hemiGround: "#1a1410", hemiI: 0.16,
        env: 0.05, exposure: 1.12, lamp: 1, motes: 0, ceiling: 0.03,
    },
};

const VIEWS = {
    room: { pos: [2.8, 1.98, 3.9], target: [-0.3, 0.66, -0.1] },
    bed: { pos: [0.0, 1.62, 3.95], target: [0, 0.55, -0.05] },
    detail: { pos: [1.25, 1.22, 0.85], target: [-0.05, 0.6, -0.72] },
};

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* ---------- procedural textures ---------- */

function canvasTexture(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    return t;
}

function seeded(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function floorTexture() {
    const rnd = seeded(7);
    return canvasTexture(1024, 1024, (g, w, h) => {
        const rows = 6;
        const rowH = h / rows;
        for (let r = 0; r < rows; r++) {
            let x = -rnd() * 400;
            while (x < w) {
                const len = 380 + rnd() * 420;
                const l = 60 + rnd() * 8;
                g.fillStyle = `hsl(${28 + rnd() * 6}, ${34 + rnd() * 8}%, ${l}%)`;
                g.fillRect(x, r * rowH, len, rowH);
                for (let i = 0; i < 26; i++) {
                    g.strokeStyle = `rgba(90, 55, 30, ${0.03 + rnd() * 0.05})`;
                    g.lineWidth = 0.6 + rnd() * 1.4;
                    g.beginPath();
                    const y = r * rowH + rnd() * rowH;
                    g.moveTo(x, y);
                    for (let s = 0; s <= 8; s++) g.lineTo(x + (len * s) / 8, y + Math.sin(s * 0.9 + rnd()) * 2.5);
                    g.stroke();
                }
                g.fillStyle = "rgba(60, 36, 20, 0.45)";
                g.fillRect(x, r * rowH, 2, rowH);
                x += len;
            }
            g.fillStyle = "rgba(60, 36, 20, 0.5)";
            g.fillRect(0, r * rowH, w, 2);
        }
    }, { repeat: [2.2, 2.2] });
}

function rugTexture() {
    const rnd = seeded(11);
    return canvasTexture(768, 1024, (g, w, h) => {
        g.fillStyle = "#e7dccb";
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 3) {
            g.fillStyle = `rgba(120, 95, 70, ${0.04 + rnd() * 0.05})`;
            g.fillRect(0, y, w, 1);
        }
        const bands = [
            [70, 18, "#3d3a3a"], [100, 6, "#b5683f"], [116, 6, "#3d3a3a"],
            [h - 88, 18, "#3d3a3a"], [h - 112, 6, "#b5683f"], [h - 128, 6, "#3d3a3a"],
        ];
        for (const [y, hh, c] of bands) {
            g.fillStyle = c;
            g.globalAlpha = 0.85;
            g.fillRect(36, y, w - 72, hh);
        }
        g.globalAlpha = 1;
        g.strokeStyle = "rgba(61, 58, 58, 0.5)";
        g.lineWidth = 3;
        g.strokeRect(36, 36, w - 72, h - 72);
        for (let x = 40; x < w - 40; x += 7) {
            g.fillStyle = "rgba(190, 175, 150, 0.9)";
            g.fillRect(x, 0, 3, 34);
            g.fillRect(x, h - 34, 3, 34);
        }
    }, { repeat: [1, 1] });
}

function artTexture() {
    return canvasTexture(600, 800, (g, w, h) => {
        const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
        sky.addColorStop(0, "#e9d6c2");
        sky.addColorStop(1, "#efc8a3");
        g.fillStyle = sky;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#c4643a";
        g.beginPath();
        g.arc(w * 0.5, h * 0.6, w * 0.27, Math.PI, 0);
        g.fill();
        const water = ["#5e7f95", "#6f8ea1", "#4f6d84", "#8aa3b2", "#3f5b72"];
        for (let i = 0; i < 14; i++) {
            g.fillStyle = water[i % water.length];
            g.fillRect(0, h * 0.6 + i * 23, w, 23);
        }
        g.fillStyle = "rgba(240, 190, 140, 0.55)";
        for (let i = 0; i < 7; i++) {
            const ww = w * (0.36 - i * 0.04);
            g.fillRect(w / 2 - ww / 2, h * 0.6 + 8 + i * 23, ww, 5);
        }
    }, { repeat: [1, 1] });
}

function blobTexture() {
    return canvasTexture(256, 256, (g, w, h) => {
        const grad = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
        grad.addColorStop(0, "rgba(0,0,0,0.55)");
        grad.addColorStop(0.6, "rgba(0,0,0,0.25)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);
    }, { srgb: false });
}

/* ---------- the room ---------- */

export async function createRoom(canvas, { onProgress = () => {}, mobile = false } = {}) {
    let running = false;
    let visible = true;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#1d1a17");
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
    camera.position.set(...VIEWS.room.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...VIEWS.room.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.1;
    controls.maxDistance = 6.6;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = 1.5;
    controls.minAzimuthAngle = -0.62;
    controls.maxAzimuthAngle = 1.22;
    controls.rotateSpeed = 0.6;
    controls.zoomSpeed = 0.7;

    /* lights */
    const sun = new THREE.DirectionalLight("#ffffff", 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 22 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4;
    sun.target.position.set(0, 0.3, 0.2);
    scene.add(sun, sun.target);

    const hemi = new THREE.HemisphereLight("#ffffff", "#886655", 0.4);
    scene.add(hemi);

    /* walls, floor, ceiling */
    const wallMat = new THREE.MeshStandardMaterial({ color: "#ece6dc", roughness: 0.94 });
    const trimMat = new THREE.MeshStandardMaterial({ color: "#f3efe8", roughness: 0.6 });

    const W = ROOM.right - ROOM.left;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, ROOM.height), wallMat);
    back.position.set((ROOM.left + ROOM.right) / 2, ROOM.height / 2, ROOM.back);
    back.receiveShadow = back.castShadow = true;
    scene.add(back);

    const right = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.front - ROOM.back, ROOM.height), wallMat);
    right.rotation.y = -Math.PI / 2;
    right.position.set(ROOM.right, ROOM.height / 2, (ROOM.back + ROOM.front) / 2);
    right.receiveShadow = true;
    scene.add(right);

    // Left wall with a window cut out. Shape x maps to world -z after the rotation.
    const leftShape = new THREE.Shape();
    leftShape.moveTo(-ROOM.front, 0);
    leftShape.lineTo(-ROOM.back, 0);
    leftShape.lineTo(-ROOM.back, ROOM.height);
    leftShape.lineTo(-ROOM.front, ROOM.height);
    leftShape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-WIN.z1, WIN.y0);
    hole.lineTo(-WIN.z0, WIN.y0);
    hole.lineTo(-WIN.z0, WIN.y1);
    hole.lineTo(-WIN.z1, WIN.y1);
    hole.closePath();
    leftShape.holes.push(hole);
    const left = new THREE.Mesh(new THREE.ShapeGeometry(leftShape), wallMat);
    left.rotation.y = Math.PI / 2;
    left.position.x = ROOM.left;
    left.receiveShadow = left.castShadow = true;
    scene.add(left);

    // Window reveal, frame and sill.
    const winGroup = new THREE.Group();
    const wz = (WIN.z0 + WIN.z1) / 2, wl = WIN.z1 - WIN.z0, wh = WIN.y1 - WIN.y0, wy = (WIN.y0 + WIN.y1) / 2;
    const revealX = ROOM.left - WIN.depth / 2;
    const addBox = (sx, sy, sz, x, y, z, mat = wallMat, cast = true) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        winGroup.add(m);
        return m;
    };
    addBox(WIN.depth, 0.02, wl, revealX, WIN.y1 + 0.01, wz);
    addBox(WIN.depth, 0.02, wl, revealX, WIN.y0 - 0.01, wz);
    addBox(WIN.depth, wh, 0.02, revealX, wy, WIN.z0 - 0.01);
    addBox(WIN.depth, wh, 0.02, revealX, wy, WIN.z1 + 0.01);
    addBox(0.3, 0.04, wl + 0.16, ROOM.left + 0.06, WIN.y0 - 0.02, wz, trimMat); // sill
    const fx = ROOM.left - WIN.depth + 0.05;
    addBox(0.05, 0.05, wl, fx, WIN.y1 - 0.025, wz, trimMat);
    addBox(0.05, 0.05, wl, fx, WIN.y0 + 0.025, wz, trimMat);
    addBox(0.05, wh, 0.05, fx, wy, WIN.z0 + 0.025, trimMat);
    addBox(0.05, wh, 0.05, fx, wy, WIN.z1 - 0.025, trimMat);
    addBox(0.04, wh, 0.035, fx, wy, wz, trimMat);
    addBox(0.04, 0.035, wl, fx, WIN.y0 + wh * 0.68, wz, trimMat);
    scene.add(winGroup);

    // Sheer curtain on the window's far side.
    const curtainGeo = new THREE.PlaneGeometry(0.62, WIN.y1 - WIN.y0 + 0.5, 36, 12);
    const curtainBase = curtainGeo.attributes.position.array.slice();
    const curtainMat = new THREE.MeshStandardMaterial({
        color: "#fbf7f0", roughness: 1, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false,
    });
    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.rotation.y = Math.PI / 2;
    curtain.position.set(ROOM.left + 0.12, (WIN.y0 + WIN.y1) / 2 + 0.2, WIN.z0 + 0.12);
    scene.add(curtain);
    const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, wl + 0.36, 12), new THREE.MeshStandardMaterial({ color: "#2b2724", roughness: 0.4, metalness: 0.6 }));
    curtainRod.rotation.x = Math.PI / 2;
    curtainRod.position.set(ROOM.left + 0.12, WIN.y1 + 0.2, wz);
    scene.add(curtainRod);

    // Sky beyond the window.
    const skyMat = new THREE.ShaderMaterial({
        uniforms: {
            top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() },
            glow: { value: new THREE.Color() }, glowAmt: { value: 0 }, sunUv: { value: new THREE.Vector2(0.5, 0.5) },
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: `
            uniform vec3 top; uniform vec3 bottom; uniform vec3 glow; uniform float glowAmt; uniform vec2 sunUv;
            varying vec2 vUv;
            void main(){
                vec3 c = mix(bottom, top, smoothstep(0.05, 0.95, vUv.y));
                vec2 d = (vUv - sunUv) * vec2(1.6, 1.0);
                float r = dot(d, d);
                c += glow * glowAmt * (exp(-r * 22.0) * 0.9 + exp(-r * 900.0) * 1.4);
                gl_FragColor = vec4(c, 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), skyMat);
    sky.rotation.y = Math.PI / 2;
    sky.position.set(ROOM.left - 3.2, 1.8, wz);
    scene.add(sky);
    // Distant treeline silhouette.
    const hillMat = new THREE.MeshBasicMaterial({ color: "#2c2a33" });
    const hillShape = new THREE.Shape();
    hillShape.moveTo(-4.5, -1);
    const rndH = seeded(3);
    for (let i = 0; i <= 40; i++) {
        const x = -4.5 + (9 * i) / 40;
        hillShape.lineTo(x, 0.12 + Math.sin(i * 0.7) * 0.06 + rndH() * 0.14);
    }
    hillShape.lineTo(4.5, -1);
    const hills = new THREE.Mesh(new THREE.ShapeGeometry(hillShape), hillMat);
    hills.rotation.y = Math.PI / 2;
    hills.position.set(ROOM.left - 3.1, 0.55, wz);
    scene.add(hills);

    const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.62, metalness: 0 });
    floorMat.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.right - ROOM.left, ROOM.front - ROOM.back), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((ROOM.left + ROOM.right) / 2, 0, (ROOM.back + ROOM.front) / 2);
    floor.receiveShadow = true;
    scene.add(floor);

    const ceilingMat = new THREE.MeshStandardMaterial({ color: "#f4f1ec", roughness: 1, emissive: new THREE.Color("#000000") });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, ROOM.front - ROOM.back), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set((ROOM.left + ROOM.right) / 2, ROOM.height, (ROOM.back + ROOM.front) / 2);
    ceiling.castShadow = true;
    scene.add(ceiling);

    // Skirting boards.
    const skirtBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.09, 0.02), trimMat);
    skirtBack.position.set((ROOM.left + ROOM.right) / 2, 0.045, ROOM.back + 0.01);
    const skirtLeft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, ROOM.front - ROOM.back), trimMat);
    skirtLeft.position.set(ROOM.left + 0.01, 0.045, (ROOM.back + ROOM.front) / 2);
    const skirtRight = skirtLeft.clone();
    skirtRight.position.x = ROOM.right - 0.01;
    scene.add(skirtBack, skirtLeft, skirtRight);

    // Dhurrie rug.
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.3), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.004, 0.55);
    rug.receiveShadow = true;
    scene.add(rug);

    // Framed print above the bed.
    const art = new THREE.Group();
    const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.06, 0.035), new THREE.MeshStandardMaterial({ color: "#2a2420", roughness: 0.5 }));
    const artMount = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.98), new THREE.MeshStandardMaterial({ color: "#f5efe6", roughness: 0.9 }));
    artMount.position.z = 0.018;
    const artPrint = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.72), new THREE.MeshStandardMaterial({ map: artTexture(), roughness: 0.85 }));
    artPrint.position.z = 0.019;
    art.add(artFrame, artMount, artPrint);
    art.position.set(0, 1.72, ROOM.back + 0.02);
    art.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(art);

    /* nightstands, lamp, plant */
    const woodMat = new THREE.MeshStandardMaterial({ color: "#6b4a35", roughness: 0.55 });
    function nightstand() {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.42), woodMat);
        body.position.y = 0.3;
        const legMat = new THREE.MeshStandardMaterial({ color: "#2a2522", roughness: 0.4, metalness: 0.5 });
        for (const [x, z] of [[-0.21, -0.17], [0.21, -0.17], [-0.21, 0.17], [0.21, 0.17]]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.06, 10), legMat);
            leg.position.set(x, 0.03, z);
            g.add(leg);
        }
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.008, 0.005), new THREE.MeshStandardMaterial({ color: "#2a1d15" }));
        seam.position.set(0, 0.36, 0.212);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), new THREE.MeshStandardMaterial({ color: "#c49a52", metalness: 0.9, roughness: 0.3 }));
        knob.position.set(0, 0.44, 0.222);
        g.add(body, seam, knob);
        g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        return g;
    }
    const standR = nightstand();
    const standL = nightstand();
    standR.position.set(1.32, 0, -0.86);
    standL.position.set(-1.32, 0, -0.86);
    scene.add(standR, standL);

    const lamp = new THREE.Group();
    const lampBase = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 20), new THREE.MeshStandardMaterial({ color: "#c97b55", roughness: 0.35 }));
    lampBase.scale.set(1, 1.15, 1);
    lampBase.position.y = 0.115;
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), new THREE.MeshStandardMaterial({ color: "#c49a52", metalness: 0.9, roughness: 0.3 }));
    lampStem.position.y = 0.28;
    const shadeMat = new THREE.MeshStandardMaterial({ color: "#f3ebdd", roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color("#ffb066"), emissiveIntensity: 0 });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.19, 40, 1, true), shadeMat);
    shade.position.y = 0.42;
    lamp.add(lampBase, lampStem, shade);
    lampBase.castShadow = true;
    const bulb = new THREE.PointLight("#ffb46e", 0, 7, 2);
    bulb.position.y = 0.4;
    lamp.add(bulb);
    lamp.position.set(0, 0.55, 0);
    standR.add(lamp);

    const books = new THREE.Group();
    const bookColours = ["#4a5a6a", "#c9b79c", "#8a4f3d"];
    bookColours.forEach((c, i) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.26 - i * 0.02, 0.035, 0.19 - i * 0.01), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
        b.position.y = 0.0175 + i * 0.035;
        b.rotation.y = (i - 1) * 0.12;
        b.castShadow = true;
        books.add(b);
    });
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 24), new THREE.MeshStandardMaterial({ color: "#e8e0d4", roughness: 0.3 }));
    vase.position.set(0.05, 0.105 + 0.08, 0);
    vase.castShadow = true;
    books.add(vase);
    const twigMat = new THREE.MeshStandardMaterial({ color: "#5a4636", roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
        const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.42, 5), twigMat);
        twig.position.set(0.05 + (i - 1) * 0.03, 0.39, (i - 1) * 0.02);
        twig.rotation.z = (i - 1) * 0.28;
        twig.castShadow = true;
        books.add(twig);
    }
    books.position.set(-0.02, 0.55, 0.0);
    standL.add(books);

    // Snake plant in the corner by the window.
    const plant = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 32), new THREE.MeshStandardMaterial({ color: "#b8694a", roughness: 0.85 }));
    pot.position.y = 0.17;
    pot.castShadow = true;
    plant.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: "#3e5d3c", roughness: 0.55, side: THREE.DoubleSide });
    const rndP = seeded(19);
    for (let i = 0; i < 11; i++) {
        const h = 0.55 + rndP() * 0.55;
        const s = new THREE.Shape();
        s.moveTo(-0.035, 0);
        s.quadraticCurveTo(-0.05, h * 0.5, 0, h);
        s.quadraticCurveTo(0.05, h * 0.5, 0.035, 0);
        s.closePath();
        const leaf = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), leafMat);
        const a = rndP() * Math.PI * 2;
        leaf.position.set(Math.cos(a) * 0.07, 0.32, Math.sin(a) * 0.07);
        leaf.rotation.set((rndP() - 0.5) * 0.35, a, (rndP() - 0.5) * 0.3);
        leaf.castShadow = true;
        plant.add(leaf);
    }
    plant.position.set(ROOM.left + 0.42, 0, ROOM.back + 0.45);
    scene.add(plant);

    // Soft contact shadow under the bed.
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.0), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity: 0.8 }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(0, 0.006, 0.02);
    scene.add(blob);

    // Dust in the light from the window.
    const moteCount = mobile ? 120 : 220;
    const motePos = new Float32Array(moteCount * 3);
    const moteSeed = new Float32Array(moteCount);
    const rndM = seeded(5);
    for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = ROOM.left + 0.2 + rndM() * 2.6;
        motePos[i * 3 + 1] = 0.6 + rndM() * 1.8;
        motePos[i * 3 + 2] = WIN.z0 + rndM() * (WIN.z1 - WIN.z0 + 0.8);
        moteSeed[i] = rndM() * 100;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({ color: "#ffe2bf", size: 0.012, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    /* the bed */
    const fabrics = { sheet: [], duvet: [], extra: [] };
    const extraNodes = [];
    let bedRoot = null;
    const pillowNodes = [];

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(MODEL_URL, (e) => {
        if (e.total) onProgress(e.loaded / e.total);
    });
    bedRoot = gltf.scene;
    const bedNode = bedRoot.getObjectByName("Bed_01") || bedRoot;

    bedRoot.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const name = o.material.name;
        const role = { "sheet-mat": "sheet", "pillow-mat": "sheet", "duvet-mat": "duvet", "sheetx-mat": "extra", "pillowx-mat": "extra" }[name];
        if (role) {
            const src = o.material;
            const m = new THREE.MeshPhysicalMaterial({
                name,
                map: src.map,
                normalMap: src.normalMap,
                normalScale: new THREE.Vector2(0.9, 0.9),
                roughnessMap: src.roughnessMap,
                roughness: 0.92,
                metalness: 0,
                sheen: 0.55,
                sheenRoughness: 0.45,
                sheenColor: new THREE.Color("#ffffff"),
                color: new THREE.Color(PLAIN),
            });
            o.material = m;
            fabrics[role].push(m);
            if (role === "extra") extraNodes.push(o);
        }
        if (/^pillow/.test(o.name) || /^pillow/.test(o.parent?.name || "")) pillowNodes.push(o.parent?.name?.startsWith("pillow") ? o.parent : o);
    });
    // The model only has the metal base on one side; mirror it for the other.
    const metal = bedRoot.getObjectByName("Plane002") || bedRoot.getObjectByName("Plane.002");
    if (metal) {
        const twin = metal.clone();
        twin.scale.x *= -1;
        metal.parent.add(twin);
    }
    // Hide the spare set until one is picked.
    for (const n of extraNodes) {
        n.visible = false;
        n.userData.baseY = n.position.y;
    }
    for (const p of new Set(pillowNodes)) p.userData.baseScaleX = p.scale.x;
    scene.add(bedRoot);

    /* state + animation */
    const tweens = new Map();
    function tween(key, ms, apply, ease = easeInOut) {
        tweens.set(key, { start: performance.now(), ms, apply, ease });
        wake();
    }

    const fabricState = {
        sheet: { base: null, preview: null },
        duvet: { base: null, preview: null },
        extra: { base: null, preview: null },
    };

    function fabricColour(hex) {
        const c = new THREE.Color(hex);
        // The neutral weave texture averages about 0.9, so lift the colour to match the swatch.
        c.multiplyScalar(1.1);
        c.r = Math.min(c.r, 1); c.g = Math.min(c.g, 1); c.b = Math.min(c.b, 1);
        return c;
    }

    function refreshFabric(role, ms = 420) {
        const st = fabricState[role];
        const hex = st.preview || st.base;
        const mats = fabrics[role];
        if (!mats.length) return;
        if (role === "extra") {
            const show = !!hex;
            const wasHidden = !extraNodes[0]?.visible;
            if (show && wasHidden) {
                extraNodes.forEach((n) => { n.visible = true; });
                tween("extra-drop", 650, (t) => extraNodes.forEach((n) => { n.position.y = n.userData.baseY + (1 - t) * 0.35; }), easeOut);
            } else if (!show) {
                extraNodes.forEach((n) => { n.visible = false; n.position.y = n.userData.baseY; });
                return;
            }
        }
        const to = fabricColour(hex || PLAIN);
        const from = mats[0].color.clone();
        const sheenTo = new THREE.Color(hex || PLAIN).lerp(new THREE.Color("#ffffff"), 0.55);
        const sheenFrom = mats[0].sheenColor.clone();
        tween("fabric-" + role, ms, (t) => {
            for (const m of mats) {
                m.color.copy(from).lerp(to, t);
                m.sheenColor.copy(sheenFrom).lerp(sheenTo, t);
            }
        });
    }

    let width = 1;
    function applyWidth(s) {
        bedNode.scale.x = s;
        for (const p of new Set(pillowNodes)) p.scale.x = p.userData.baseScaleX / Math.sqrt(s);
        const gap = 0.88 * s + 0.44;
        standR.position.x = gap;
        standL.position.x = -gap;
        blob.scale.x = s;
    }

    let lightNow = { ...LIGHTS.saanjh };
    let lightName = "saanjh";
    function applyLight(L) {
        skyMat.uniforms.top.value.set(L.skyTop);
        skyMat.uniforms.bottom.value.set(L.skyBottom);
        skyMat.uniforms.glow.value.set(L.glow);
        skyMat.uniforms.glowAmt.value = L.glowAmt;
        skyMat.uniforms.sunUv.value.set(L.sunUv[0], L.sunUv[1]);
        sun.color.set(L.sun);
        sun.intensity = L.sunI;
        sun.position.set(...L.sunPos);
        hemi.color.set(L.hemiSky);
        hemi.groundColor.set(L.hemiGround);
        hemi.intensity = L.hemiI;
        scene.environmentIntensity = L.env;
        renderer.toneMappingExposure = L.exposure;
        bulb.intensity = L.lamp * 3.4;
        shadeMat.emissiveIntensity = L.lamp * 1.6;
        moteMat.opacity = L.motes;
        hillMat.color.set(L.skyBottom).lerp(new THREE.Color("#1c1a22"), 0.78);
        ceilingMat.emissive.copy(wallMat.color).multiplyScalar(L.ceiling ?? 0.2);
    }
    function mixLight(a, b, t) {
        const out = {};
        for (const k of Object.keys(b)) {
            const va = a[k], vb = b[k];
            if (typeof vb === "number") out[k] = va + (vb - va) * t;
            else if (Array.isArray(vb)) out[k] = vb.map((v, i) => va[i] + (v - va[i]) * t);
            else out[k] = "#" + new THREE.Color(va).lerp(new THREE.Color(vb), t).getHexString();
        }
        return out;
    }
    applyLight(lightNow);

    function fitCamera() {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Keep a steady horizontal field of view so narrow phone screens still show the whole bed.
        const hfov = THREE.MathUtils.degToRad(58);
        const vfov = 2 * Math.atan(Math.tan(hfov / 2) / camera.aspect);
        camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(vfov), 30, 72);
        camera.updateProjectionMatrix();
        wake();
    }
    new ResizeObserver(fitCamera).observe(canvas);
    fitCamera();

    /* render loop, paused when off screen */
    let lastInteraction = performance.now();
    const clock = new THREE.Clock();
    controls.addEventListener("change", () => { lastInteraction = performance.now(); wake(); });

    function frame() {
        if (!running) return;
        const now = performance.now();
        const t = clock.getElapsedTime();
        for (const [key, tw] of tweens) {
            const p = Math.min(1, (now - tw.start) / tw.ms);
            tw.apply(tw.ease(p));
            if (p >= 1) tweens.delete(key);
        }
        controls.update();

        // Curtain breathing and drifting dust.
        const pos = curtainGeo.attributes.position;
        const breeze = lightName === "night" ? 0.25 : 1;
        for (let i = 0; i < pos.count; i++) {
            const x = curtainBase[i * 3], y = curtainBase[i * 3 + 1];
            const fold = Math.sin(x * 34) * 0.035;
            const sway = Math.sin(t * 0.9 + x * 6 + y * 1.5) * 0.02 * breeze * (1 - (y + 1.1) / 2.4);
            pos.setZ(i, fold + sway);
        }
        pos.needsUpdate = true;
        curtainGeo.computeVertexNormals();
        if (moteMat.opacity > 0.01) {
            const mp = moteGeo.attributes.position;
            for (let i = 0; i < moteCount; i++) {
                const s = moteSeed[i];
                mp.array[i * 3 + 1] += Math.sin(t * 0.3 + s) * 0.0006 + 0.0002;
                mp.array[i * 3] += Math.cos(t * 0.2 + s) * 0.0004;
                if (mp.array[i * 3 + 1] > 2.5) mp.array[i * 3 + 1] = 0.6;
            }
            mp.needsUpdate = true;
        }

        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    }
    function wake() {
        if (running || !visible || document.hidden) return;
        running = true;
        requestAnimationFrame(frame);
    }
    function sleep() { running = false; }
    new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        visible ? wake() : sleep();
    }).observe(canvas);
    document.addEventListener("visibilitychange", () => (document.hidden ? sleep() : wake()));
    wake();

    /* camera moves */
    function setView(name, ms = 1100) {
        const v = VIEWS[name];
        if (!v) return;
        const fromP = camera.position.clone(), fromT = controls.target.clone();
        const toP = new THREE.Vector3(...v.pos), toT = new THREE.Vector3(...v.target);
        // Narrow screens: step back a little so the bed and both nightstands fit.
        if (camera.aspect < 0.9 && name !== "detail") toP.sub(toT).multiplyScalar(1.12).add(toT);
        const prev = { min: controls.minAzimuthAngle, max: controls.maxAzimuthAngle };
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        tween("camera", ms, (t) => {
            camera.position.lerpVectors(fromP, toP, t);
            controls.target.lerpVectors(fromT, toT, t);
            if (t >= 1) Object.assign(controls, { minAzimuthAngle: prev.min, maxAzimuthAngle: prev.max });
        });
    }

    return {
        setFabric(role, hex) {
            fabricState[role].base = hex;
            fabricState[role].preview = null;
            refreshFabric(role);
        },
        preview(role, hex) {
            if (fabricState[role].preview === hex) return;
            fabricState[role].preview = hex;
            refreshFabric(role, 260);
        },
        setSize(size) {
            const to = size === "king" ? 1.2 : 1;
            const from = width;
            width = to;
            tween("size", 750, (t) => applyWidth(from + (to - from) * t));
        },
        setLight(name) {
            const target = LIGHTS[name];
            if (!target) return;
            const from = { ...lightNow };
            lightName = name;
            tween("light", 1400, (t) => {
                lightNow = mixLight(from, target, t);
                applyLight(lightNow);
            });
        },
        setWall(hex) {
            const from = wallMat.color.clone(), to = new THREE.Color(hex);
            tween("wall", 600, (t) => wallMat.color.copy(from).lerp(to, t));
        },
        setView,
        snapshot(scale = 2) {
            const rect = canvas.getBoundingClientRect();
            const pr = renderer.getPixelRatio();
            renderer.setPixelRatio(scale);
            renderer.setSize(rect.width, rect.height, false);
            renderer.render(scene, camera);
            const url = canvas.toDataURL("image/jpeg", 0.92);
            renderer.setPixelRatio(pr);
            renderer.setSize(rect.width, rect.height, false);
            renderer.render(scene, camera);
            return url;
        },
        idleFor() { return performance.now() - lastInteraction; },
        controls,
    };
}
