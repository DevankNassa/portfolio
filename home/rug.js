// The rug at the end: a cloth mesh in WebGL 2. It hangs from the loom while it is woven, then flies.
// Each patch is one of the products; the texture is redrawn with whatever the visitor left them set to.
const TW = 640, TH = 1000, NX = 24, NY = 36;
const BORDER = 30, FR = 34, NAMEH = 92;
const COLS = 2, ROWS = 3, PX = BORDER + 14, PY = FR + BORDER + 14, PW = (TW - 2 * PX - 14) / 2, PH = (TH - 2 * PY - NAMEH - 14 * 2) / 3;
export const PATCHES = ['instant-playlist', 'saanjh', 'kosh', 'chemistry', 'lottery', 'ai-class'];
const cell = (i) => [PX + (i % COLS) * (PW + 14), PY + Math.floor(i / COLS) * (PH + 14)];

function paint(c, st) {
  c.clearRect(0, 0, TW, TH);
  c.strokeStyle = '#fbf3e4'; c.lineWidth = 4; c.lineCap = 'round';
  for (let x = 10; x < TW; x += 13) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, FR + 4); c.moveTo(x, TH - FR - 4); c.lineTo(x, TH - 4); c.stroke(); }
  c.fillStyle = '#12233f'; c.fillRect(0, FR, TW, TH - 2 * FR);
  // one unbroken thread round the edge, changing colour as it did on the walk
  const cols = ['#d4683a', '#e8a37a', '#5b8def', '#46a653', '#e0382e', '#e23c80'];
  const x0 = 15, y0 = FR + 15, x1 = TW - 15, y1 = TH - FR - 15, per = 2 * (x1 - x0 + y1 - y0);
  c.lineWidth = 9; c.lineCap = 'butt';
  cols.forEach((k, i) => { c.strokeStyle = k; c.setLineDash([24, 13]); c.save(); c.beginPath();
    const at = (d) => { d %= per; const w = x1 - x0, h = y1 - y0; return d < w ? [x0 + d, y0] : d < w + h ? [x1, y0 + d - w] : d < 2 * w + h ? [x1 - (d - w - h), y1] : [x0, y1 - (d - 2 * w - h)]; };
    for (let d = (per * i) / 6; d <= (per * (i + 1)) / 6; d += 4) { const p = at(d); d === (per * i) / 6 ? c.moveTo(...p) : c.lineTo(...p); } c.stroke(); c.restore(); });
  c.setLineDash([]);
  const patch = (i, bg, f) => { const [x, y] = cell(i); c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, PW, PH); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, PW, PH); f(PW, PH); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.setLineDash([12, 9]); c.strokeRect(x + 9, y + 9, PW - 18, PH - 18); c.setLineDash([]); };
  const rr = (x, y, w, h, r, k) => { c.fillStyle = k; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const dot = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  patch(0, '#f2dfbd', (w, h) => st.mix.slice(0, 4).forEach((s, i) => { const x = w * (0.2 + i * 0.2); rr(x - 21, h * 0.2, 42, h * 0.6, 21, '#fff8ea'); dot(x, h * { only: 0.28, any: 0.5, no: 0.72 }[s], 25, { only: '#6c8a4f', any: '#a39a8c', no: '#d4683a' }[s]); }));
  patch(1, { morning: '#f7dfb8', saanjh: '#e39a72', night: '#39415f' }[st.light], (w, h) => { rr(w * 0.2, h * 0.14, w * 0.6, h * 0.16, 8, '#5b3420'); rr(w * 0.22, h * 0.24, w * 0.56, h * 0.62, 10, '#fff6e8'); rr(w * 0.27, h * 0.28, w * 0.2, h * 0.12, 8, '#e8dac4'); rr(w * 0.53, h * 0.28, w * 0.2, h * 0.12, 8, '#e8dac4'); rr(w * 0.17, h * 0.46, w * 0.66, h * 0.42, 10, st.duvet); rr(w * 0.17, h * 0.46, w * 0.66, h * 0.08, 6, 'rgba(255,255,255,.35)'); });
  patch(2, '#e6eefb', (w, h) => { const m = Math.max(...st.kosh.map(Math.abs)); c.fillStyle = '#1e3a5f'; c.fillRect(w * 0.14, h * 0.57, w * 0.72, 5); st.kosh.forEach((v, i) => { const b = Math.max(12, (Math.abs(v) / m) ** 0.45 * h * (v < 0 ? 0.24 : 0.38)); c.fillStyle = v < 0 ? '#e0382e' : '#2563eb'; c.fillRect(w * (0.16 + i * 0.088), v < 0 ? h * 0.57 + 5 : h * 0.57 - b, w * 0.06, b); }); });
  patch(3, '#fff37a', (w, h) => { c.save(); c.translate(w / 2, h / 2); c.lineWidth = 9; c.lineJoin = 'round'; c.strokeStyle = '#1c1c1c'; const f = () => { c.beginPath(); c.moveTo(-20, -h * 0.33); c.lineTo(-20, -h * 0.08); c.lineTo(-66, h * 0.3); c.lineTo(66, h * 0.3); c.lineTo(20, -h * 0.08); c.lineTo(20, -h * 0.33); }; f(); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); c.fillStyle = '#2f8f3a'; c.fillRect(-90, h * 0.08, 180, h); c.restore(); f(); c.stroke(); c.beginPath(); c.moveTo(-32, -h * 0.33); c.lineTo(32, -h * 0.33); c.stroke(); dot(-14, h * 0.17, 8, '#fff'); dot(16, h * 0.21, 5, '#fff'); c.restore(); });
  patch(4, '#d7261e', (w, h) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 128px "Inter Tight",sans-serif'; c.fillText('7', w * 0.3, h * 0.53); c.fillText('7', w * 0.56, h * 0.53); c.save(); c.translate(w * 0.81, h * 0.49); c.rotate(0.14); c.fillText('6', 0, 8); c.restore(); });
  patch(5, '#c91f66', (w, h) => [0, 1, 2].forEach((i) => { const y = h * (0.27 + i * 0.23); rr(w * 0.16, y - 17, 34, 34, 7, '#fff'); c.strokeStyle = '#c91f66'; c.lineWidth = 7; c.beginPath(); c.moveTo(w * 0.16 + 8, y); c.lineTo(w * 0.16 + 15, y + 8); c.lineTo(w * 0.16 + 27, y - 8); c.stroke(); rr(w * 0.36, y - 7, w * [0.46, 0.36, 0.42][i], 14, 7, 'rgba(255,255,255,.75)'); }));
  c.fillStyle = '#fbf3e4'; c.font = '700 66px "Familjen Grotesk",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Devank Nassa', TW / 2, TH - PY - NAMEH / 2 + 12);
}

export function createRug(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec4 p; layout(location=1) in vec2 uv; layout(location=2) in vec3 n; out vec2 v; out vec3 nn; void main(){ v=uv; nn=n; gl_Position=p; }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 v; in vec3 nn; uniform sampler2D tex; uniform float woven; out vec4 o;
    void main(){
      vec3 n=normalize(nn); if(n.z<0.) n=-n;
      float lit=.66+.42*max(0.,dot(n,normalize(vec3(-.35,-.5,.8))));
      if(v.y>woven){ float a=step(.62,fract(v.x*46.))*.55; if(woven>=1.) a=0.; o=vec4(vec3(.98,.95,.89)*lit*a,a); return; }
      vec4 c=texture(tex,v);
      vec2 g=v*vec2(150.,234.); vec2 fw=fwidth(g); float k=clamp(1.-max(fw.x,fw.y)*1.1,0.,1.);
      float rib=.5+.5*sin(g.y*6.283); float warp=.5+.5*sin(g.x*6.283+floor(g.y)*3.14159);
      c.rgb*=mix(1.,.86+.12*rib+.08*warp,k)*lit;
      if(v.y>woven-.012) c.rgb*=1.12;
      o=c; }`));
  gl.linkProgram(pr); gl.useProgram(pr);
  const uW = gl.getUniformLocation(pr, 'woven');
  const N = (NX + 1) * (NY + 1), pos = new Float32Array(N * 4), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), P = new Float32Array(N * 3);
  const idx = new Uint16Array(NX * NY * 6);
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = j * (NX + 1) + i; uv[a * 2] = i / NX; uv[a * 2 + 1] = j / NY; if (i < NX && j < NY) { idx.set([a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1], k); k += 6; } }
  const buf = (loc, n, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
  const bp = buf(0, 4, pos, gl.DYNAMIC_DRAW); buf(1, 2, uv, gl.STATIC_DRAW); const bn = buf(2, 3, nor, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const tc = document.createElement('canvas'); tc.width = TW; tc.height = TH; const c2 = tc.getContext('2d');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let W = 1, H = 1, rw = 100, rh = 150, cx = 0, top = 0;
  const h = new Float32Array(N), hv = new Float32Array(N);
  let acc = 0;
  function ripple(dt) {
    acc = Math.min(acc + dt, 0.05);
    while (acc >= 1 / 90) { acc -= 1 / 90; const d = 1 / 90;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const a = j * (NX + 1) + i, l = h[i ? a - 1 : a], r = h[i < NX ? a + 1 : a], u = h[j ? a - NX - 1 : a], b = h[j < NY ? a + NX + 1 : a]; hv[a] += ((l + r + u + b - 4 * h[a]) * 620 - h[a] * 26 - hv[a] * 1.9) * d; }
      for (let a = 0; a < N; a++) h[a] += hv[a] * d; }
  }
  const mixf = (a, b, t) => a + (b - a) * t;
  return {
    cv,
    setState(st) { paint(c2, st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); gl.generateMipmap(gl.TEXTURE_2D); },
    // w,h: canvas size in css px. The hanging rug's top edge sits at `y`, centred.
    resize(w, hh, y, rugW) { W = w; H = hh; const d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = hh * d; cv.style.width = w + 'px'; cv.style.height = hh + 'px'; gl.viewport(0, 0, cv.width, cv.height); rw = rugW; rh = (rugW * TH) / TW; cx = w / 2; top = y; },
    size: () => [rw, rh],
    draw(t, dt, woven, fly, sway) {
      ripple(dt);
      const D = 1100, a = fly * 0.92, roll = fly * (Math.sin(t * 0.9) * 0.07 + sway * 0.12), yaw = fly * (Math.sin(t * 0.55) * 0.13 - sway * 0.1), sc = mixf(1, 1.36, fly);
      const cy = mixf(top + rh / 2, H * 0.53 + Math.sin(t * 1.25) * 9, fly), ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(roll), sr = Math.sin(roll), cw = Math.cos(yaw), sw = Math.sin(yaw), amp = rw * 0.045;
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i, u = i / NX, v = j / NY;
        // hanging: still at the beam, looser towards the bottom. flying: waves run from the front edge back
        const hang = Math.sin(v * 5 - t * 1.7 + u * 1.4) * v * v * amp * 0.9 + h[k] * Math.min(1, v * 4);
        const wind = Math.sin(v * 8.2 + t * 3.1 + Math.sin(u * 3 + t) * 0.5) * amp * (0.55 + 0.6 * Math.abs(v - 0.5) * 2) + Math.sin(u * 6.3 + t * 2.1) * amp * 0.35 + Math.max(0, v - 0.86) ** 2 * rh * 3.2 + h[k];
        let x = (u - 0.5) * rw * sc, y = (v - 0.5) * rh * sc, z = mixf(hang, wind, fly);
        let y2 = y * ca - z * sa, z2 = y * sa + z * ca; const x2 = x * cw + z2 * sw; z2 = -x * sw + z2 * cw;
        P[k * 3] = x2 * cr - y2 * sr; P[k * 3 + 1] = x2 * sr + y2 * cr; P[k * 3 + 2] = z2;
        const w = (D - z2) / D, X = cx + P[k * 3] / w, Y = cy + P[k * 3 + 1] / w;
        pos[k * 4] = ((X / W) * 2 - 1) * w; pos[k * 4 + 1] = (1 - (Y / H) * 2) * w; pos[k * 4 + 2] = (-z2 / 1500) * w; pos[k * 4 + 3] = w;
      }
      for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i, l = (i ? k - 1 : k) * 3, r = (i < NX ? k + 1 : k) * 3, u = (j ? k - NX - 1 : k) * 3, b = (j < NY ? k + NX + 1 : k) * 3;
        const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[b] - P[u], by = P[b + 1] - P[u + 1], bz = P[b + 2] - P[u + 2];
        nor[k * 3] = ay * bz - az * by; nor[k * 3 + 1] = az * bx - ax * bz; nor[k * 3 + 2] = ax * by - ay * bx;
      }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos); gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, nor);
      gl.uniform1f(uW, woven); if (woven > 0) gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    },
    // where a point of the cloth is on the canvas, in css px
    at(u, v) { const k = Math.round(v * NY) * (NX + 1) + Math.round(u * NX), w = pos[k * 4 + 3] || 1; return [((pos[k * 4] / w + 1) / 2) * W, ((1 - pos[k * 4 + 1] / w) / 2) * H]; },
    hit(x, y) { let b = 1e9, bk = -1; for (let k = 0; k < N; k++) { const w = pos[k * 4 + 3] || 1, d = Math.hypot(((pos[k * 4] / w + 1) / 2) * W - x, ((1 - pos[k * 4 + 1] / w) / 2) * H - y); if (d < b) { b = d; bk = k; } } return b < 26 ? [uv[bk * 2], uv[bk * 2 + 1]] : null; },
    poke(u, v, f) { for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const d = ((i / NX - u) * rw) ** 2 + ((j / NY - v) * rh) ** 2; hv[j * (NX + 1) + i] += f * Math.exp(-d / (rw * rw * 0.018)); } },
    patchAt(u, v) { const x = u * TW, y = v * TH; for (let i = 0; i < 6; i++) { const [a, b] = cell(i); if (x > a && x < a + PW && y > b && y < b + PH) return PATCHES[i]; } return null; },
  };
}
