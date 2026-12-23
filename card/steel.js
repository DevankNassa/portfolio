// Heat-coloured steel. Each pattern number gives a different plate, baked once into a texture.
import * as THREE from 'three';

const FRAG = `
precision highp float; varying vec2 vUv; uniform float seed;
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
void main(){
  vec2 p=vUv*vec2(1.1,1.7);
  vec2 o=vec2(mod(seed*17.13,97.),mod(seed*5.71,89.));
  vec2 q=vec2(fbm(p*1.3+o),fbm(p*1.3+o+5.2));
  vec2 r=vec2(fbm(p*1.5+q*2.6+o+1.7),fbm(p*1.5+q*2.6+o+9.2));
  float n=fbm(p*1.25+r*2.1+o);
  float bias=(hash(vec2(seed,3.))-.5)*.26;
  float t=clamp((n-.5)*2.5+.53+bias,0.,1.);
  // charcoal marks: small bright islands inside the big fields
  float isl=smoothstep(.60,.72,fbm(p*6.+q*3.+o*2.)); t=mix(t,t*.55,isl*.65);
  vec3 c=ramp(t);
  float grain=noise(vUv*vec2(900.,60.))*.5+noise(vUv*vec2(300.,1400.))*.5;
  c*=.90+.2*grain;
  float isBlue=smoothstep(.43,.5,t);
  gl_FragColor=vec4(c,.15+.75*isBlue);
}`;

export class Steel {
  constructor(renderer) {
    this.r = renderer;
    this.mat = new THREE.ShaderMaterial({ uniforms: { seed: { value: 1 } }, fragmentShader: FRAG,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', depthTest: false, blending: THREE.NoBlending });
    this.scene = new THREE.Scene(); this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
    this.cam = new THREE.Camera();
    const rt = () => new THREE.WebGLRenderTarget(1100, 1700, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
    this.a = rt(); this.b = rt();
    this.small = new THREE.WebGLRenderTarget(44, 68, { depthBuffer: false });
  }
  draw(seed, target) {
    this.mat.uniforms.seed.value = seed;
    const old = this.r.getRenderTarget();
    this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); this.r.setRenderTarget(old);
  }
  // bakes the new pattern, returns how much of the plate came out blue
  next(seed) {
    [this.a, this.b] = [this.b, this.a];
    this.draw(seed, this.b); this.draw(seed, this.small);
    const px = new Uint8Array(44 * 68 * 4); this.r.readRenderTargetPixels(this.small, 0, 0, 44, 68, px);
    let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 130) n++;
    return Math.round(n / (44 * 68) * 100);
  }
}
