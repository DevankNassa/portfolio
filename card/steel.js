// The plate's finishes. Each pattern number gives a different plate, baked once into a texture.
import * as THREE from 'three';

const FRAG = `
precision highp float; varying vec2 vUv; uniform float seed,param,probe;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
vec3 ramp(float t){
  // oxide colours in the order steel shows them as it gets hotter
  vec3 c=vec3(.62,.60,.55);
  c=mix(c,vec3(.80,.60,.24),smoothstep(.16,.27,t));
  c=mix(c,vec3(.62,.27,.06),smoothstep(.27,.35,t));
  c=mix(c,vec3(.33,.05,.17),smoothstep(.35,.41,t));
  c=mix(c,vec3(.12,.035,.42),smoothstep(.41,.47,t));
  c=mix(c,vec3(.015,.07,.52),smoothstep(.47,.55,t));
  c=mix(c,vec3(.03,.25,.80),smoothstep(.57,.69,t));
  c=mix(c,vec3(.10,.42,.82),smoothstep(.74,.9,t));
  return c;
}
vec2 warp(vec2 p,vec2 o,float k){ vec2 q=vec2(fbm(p+o),fbm(p+o+5.2)); return vec2(fbm(p+q*k+o+1.7),fbm(p+q*k+o+9.2)); }
// every finish returns colour, and in alpha how rough the metal is there
#if FINISH==0
vec4 heat(vec2 p,vec2 o,out float blue){
  vec2 q=vec2(fbm(p*1.3+o),fbm(p*1.3+o+5.2));
  vec2 r=vec2(fbm(p*1.5+q*2.6+o+1.7),fbm(p*1.5+q*2.6+o+9.2));
  float n=fbm(p*1.25+r*2.1+o);
  float bias=(hash(vec2(seed,3.))-.5)*.26;
  float t=clamp((n-.5)*2.5+.53+bias,0.,1.);
  // charcoal marks: small bright islands inside the big fields
  float isl=smoothstep(.60,.72,fbm(p*6.+q*3.+o*2.)); t=mix(t,t*.55,isl*.65);
  blue=smoothstep(.43,.5,t); return vec4(ramp(t),.24);
}
#endif
#if FINISH==1
vec4 fade(vec2 p,vec2 o,float full){
  vec2 w=warp(p*.8,o,1.); float a=mix(.35,.8,hash(vec2(seed,8.)));
  float t=dot(vUv-.5,vec2(cos(a)*.75,sin(a)*1.25))+.5+(w.x-.5)*.16; t=clamp((t-.5)/mix(1.25,.92,full)+.5,0.,1.);
  vec3 c=vec3(.34,.40,.46);
  c=mix(c,vec3(1.,.72,.12),smoothstep(.02,.24,t)); c=mix(c,vec3(1.,.27,.10),smoothstep(.28,.46,t));
  c=mix(c,vec3(1.,.06,.42),smoothstep(.44,.62,t)); c=mix(c,vec3(.36,.05,.90),smoothstep(.62,.86,t));
  c=mix(c,vec3(.04,.07,.62),smoothstep(.88,1.,t)); return vec4(c,.17);
}
#endif
#if FINISH==2
float soft(vec2 p){ return noise(p)*.68+noise(p*2.1+4.7)*.26+noise(p*4.3+1.3)*.06; }
vec4 damascus(vec2 p,vec2 o){
  // folded layers: evenly stacked lines, bent by smooth pressure, then etched
  vec2 w=vec2(soft(p*1.9+o),soft(p*1.9+o+8.3)); float f=soft(p*2.3+w*2.2+o+3.1)*17.+p.y*5.;
  float ln=abs(fract(f)-.5)*2., fine=abs(fract(f*3.)-.5)*2., band=hash(vec2(floor(f),seed));
  float l=smoothstep(.30,.46,ln)*mix(.62,1.,band); l*=mix(1.,smoothstep(.12,.32,fine),.45);
  return vec4(mix(vec3(.022,.026,.036),vec3(.92,.91,.88),l)*(1.-noise(p*220.)*.10),mix(.44,.2,l));
}
#endif
#if FINISH==3
vec4 doppler(vec2 p,vec2 o,int phase){
  vec2 w=warp(p*1.1,o,2.4); float n=fbm(p*.9+w*2.6+o), m=1.-abs(2.*fbm(p*1.3+w*1.9+o+3.)-1.);
  float body=smoothstep(.36,.66,n), vein=pow(m,9.);
  vec3 A=vec3(.62,.004,.02),B=vec3(1.,.10,.10),D=vec3(.03,.0,.006);
  if(phase==1){ A=vec3(.006,.05,.72); B=vec3(.10,.48,1.); D=vec3(.0,.004,.05); }
  if(phase==2){ A=vec3(.0,.36,.11); B=vec3(.30,1.,.35); D=vec3(.0,.025,.02); }
  if(phase==3){ A=vec3(.16,.015,.30); B=vec3(.75,.16,.72); D=vec3(.006,.004,.012); }
  return vec4(mix(D,A,body)+B*vein*(.25+.75*body)*.75,.14);
}
#endif
#if FINISH==4
vec4 marble(vec2 p,vec2 o){
  vec2 w=warp(p*.9,o,3.2); float n=fbm(p*.8+w*3.+o), t=clamp((n-.5)*3.1+.60+(hash(vec2(seed,4.))-.5)*.2,0.,1.);
  vec3 c=vec3(.008,.035,.42); c=mix(c,vec3(.03,.22,.85),smoothstep(.12,.36,t)); c=mix(c,vec3(.50,.006,.03),smoothstep(.40,.47,t));
  c=mix(c,vec3(.95,.05,.02),smoothstep(.50,.62,t)); c=mix(c,vec3(1.,.66,.03),smoothstep(.66,.74,t));
  return vec4(c*(.85+.3*fbm(p*9.+w*4.)),.17);
}
#endif
#if FINISH==5
vec4 tiger(vec2 p,vec2 o){
  vec2 w=warp(p*1.2,o,1.); vec2 d=mat2(.86,.5,-.5,.86)*p; float row=d.y*7.+(w.x-.5)*3.2; float id=floor(row),f=fract(row);
  float x=d.x*2.2+hash(vec2(id,seed))*3.+(noise(vec2(d.x*7.,id))-.5)*.5; float len=.5+.5*sin(x*3.1416);
  float s=smoothstep(.0,.05,.42*len-abs(f-.5))*smoothstep(.12,.3,len);
  vec3 g=mix(vec3(1.,.60,.06),vec3(1.,.84,.34),noise(d*vec2(3.,40.)+o)); return vec4(mix(g,vec3(.13,.022,.002),s),mix(.26,.38,s));
}
#endif
void main(){
  vec2 p=vUv*vec2(1.1,1.7), o=vec2(mod(seed*17.13,97.),mod(seed*5.71,89.)); float blue=0.; vec4 c;
  #if FINISH==0
    c=heat(p,o,blue);
  #elif FINISH==1
    c=fade(p,o,param);
  #elif FINISH==2
    c=damascus(p,o);
  #elif FINISH==3
    c=doppler(p,o,int(param));
  #elif FINISH==4
    c=marble(p,o);
  #else
    c=tiger(p,o);
  #endif
  float grain=noise(vUv*vec2(900.,60.))*.5+noise(vUv*vec2(300.,1400.))*.5; c.rgb*=.90+.2*grain;
  if(probe>0.5) c=vec4(pow(c.rgb,vec3(.4545)),.15+.75*blue);
  gl_FragColor=c;
}`;

export class Steel {
  constructor(renderer) {
    this.r = renderer;
    // one small program per finish, compiled the first time that finish is used
    this.uniforms = { seed: { value: 1 }, param: { value: 0 }, probe: { value: 0 } };
    this.mats = FINISHES.map((_, i) => new THREE.ShaderMaterial({ uniforms: this.uniforms, defines: { FINISH: i }, fragmentShader: FRAG,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', depthTest: false, blending: THREE.NoBlending }));
    this.scene = new THREE.Scene(); this.scene.add(this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mats[0]));
    this.cam = new THREE.Camera();
    const rt = () => new THREE.WebGLRenderTarget(1100, 1700, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
    this.a = rt(); this.b = rt();
    this.small = new THREE.WebGLRenderTarget(44, 68, { depthBuffer: false });
  }
  draw(f, seed, target, probe = 0) {
    const u = this.uniforms; this.quad.material = this.mats[f]; u.seed.value = seed; u.probe.value = probe; u.param.value = param(f, seed);
    const old = this.r.getRenderTarget();
    this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); this.r.setRenderTarget(old);
  }
  read(f, seed) { this.draw(f, seed, this.small, 1); const px = new Uint8Array(44 * 68 * 4); this.r.readRenderTargetPixels(this.small, 0, 0, 44, 68, px); return px; }
  // bakes the new plate and says what is special about this pattern number
  next(f, seed) {
    [this.a, this.b] = [this.b, this.a]; this.draw(f, seed, this.b);
    if (f === 0) { const px = this.read(f, seed); let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 130) n++; return Math.round(n / (44 * 68) * 100) + '% blue'; }
    if (f === 1) return Math.round(80 + param(f, seed) * 20) + '% fade';
    if (f === 3) return PHASES[param(f, seed)];
    return '';
  }
  swatch(f, seed) {
    const px = this.read(f, seed), c = document.createElement('canvas'); c.width = 44; c.height = 68;
    const x = c.getContext('2d', { willReadFrequently: true }), im = x.createImageData(44, 68); for (let i = 0; i < px.length; i++) im.data[i] = i % 4 === 3 ? 255 : px[i]; x.putImageData(im, 0, 0); return c.toDataURL();
  }
}
const PHASES = ['Ruby', 'Sapphire', 'Emerald', 'Black pearl'];
const param = (f, seed) => f === 1 ? (seed * 7919 % 101) / 100 : f === 3 ? seed * 31 % 4 : 0;
// backdrop colours are linear light: bright pool, then the far corners
export const FINISHES = [
  // the swatches in img/ are drawn from these seeds (open the page with ?hand and call cardDev.swatches())
  { id: 'heat', name: 'Heat', seed: 387, wall: [[.42, .026, .010], [.030, .0022, .0016]] },
  { id: 'fade', name: 'Fade', seed: 51, wall: [[.012, .135, .125], [.0012, .012, .013]] },
  { id: 'damascus', name: 'Damascus', seed: 7, wall: [[.36, .085, .008], [.026, .005, .001]] },
  { id: 'doppler', name: 'Doppler', seed: 4, wall: [[.17, .145, .125], [.011, .009, .008]] },
  { id: 'marble', name: 'Marble', seed: 12, wall: [[.016, .13, .05], [.0015, .011, .005]] },
  { id: 'tiger', name: 'Tiger', seed: 21, wall: [[.018, .045, .24], [.002, .004, .024]] },
];
