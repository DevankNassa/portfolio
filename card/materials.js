import * as THREE from 'three';

// Light directions the foil reacts to (camera never moves, so world and view directions match).
export const FOIL_LIGHTS = [[-.55, .75, .8], [.8, .35, .7], [.1, -.8, .75], [-.9, -.25, .55]].map(v => new THREE.Vector3(...v).normalize());

/* ---------------------------------------------------------------- stickers */
const HOLO = `
vec3 bump(vec3 x,vec3 o){ return clamp(1.-x*x-o,0.,1.); }
// visible spectrum, 400 to 700 nm (six-bump fit by Alan Zucconi)
vec3 spectral(float nm){ float x=clamp((nm-400.)/300.,0.,1.);
  return (bump(vec3(3.54585104,2.93225262,2.41593945)*(x-vec3(.69549072,.49228336,.27699880)),vec3(.02312639,.15225084,.52607955))
        +bump(vec3(3.90307140,3.21182957,3.96587128)*(x-vec3(.11748627,.86755042,.66077860)),vec3(.84897130,.88445281,.73949448))); }
// diffraction grating: colour depends on the angle between light, groove and eye
vec3 grating(vec3 V,vec3 G,vec3 P,float pitch,float spread){
  vec3 c=vec3(0.);
  for(int i=0;i<4;i++){ vec3 H=uL[i]+V; float u=abs(dot(H,G)),v=dot(H,P),f=exp(-v*v*spread);
    for(int m=1;m<=3;m++) c+=spectral(u*pitch/float(m))*f/float(m); }
  return c; }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;
const VERT_PARS = `
uniform float uPeel,uCurl; uniform vec2 uSize; varying vec3 vT,vB; varying vec2 vP;
void peel(inout vec3 p,inout vec3 n,inout vec3 t,inout vec3 b){
  vec2 d=normalize(vec2(.62,-.78)),e=vec2(-d.y,d.x); float R=uCurl, smax=.5*(uSize.x*abs(d.x)+uSize.y*abs(d.y))*.93;
  float s0=mix(smax,-smax-3.2*R,uPeel), s=dot(p.xy,d), k=s-s0;
  if(uPeel>0.&&k>0.){ float th=min(k/R,2.75), over=max(k-R*2.75,0.);
    float ns=s0+R*sin(th)+over*cos(th), z=R*(1.-cos(th))+over*sin(th);
    p.xy+=d*(ns-s); p.z+=z;
    vec3 D=vec3(d,0.),nd=D*cos(th)+vec3(0,0,sin(th));
    n=vec3(0,0,cos(th))-D*sin(th);
    t=nd*d.x+vec3(e,0.)*e.x; b=nd*d.y+vec3(e,0.)*e.y; }
}`;

export function stickerMaterial(kind, tex, size) {
  const fabric = kind === 'patch', gold = kind === 'gold';
  const m = new THREE.MeshPhysicalMaterial({
    map: tex.color, side: THREE.DoubleSide, alphaTest: .5, alphaToCoverage: true,
    roughness: fabric ? .78 : .42, metalness: 0, clearcoat: fabric || gold ? 0 : 1, clearcoatRoughness: .07,
    sheen: fabric ? 1 : 0, sheenRoughness: .4, sheenColor: new THREE.Color(.25, .25, .3), envMapIntensity: fabric ? .75 : 1,
  });
  m.userData.u = {
    uData: { value: tex.data }, uMap2: { value: tex.color2 || tex.color }, uData2: { value: tex.data2 || tex.data },
    uPeel: { value: 0 }, uCurl: { value: .26 }, uSize: { value: new THREE.Vector2(...size) }, uL: { value: FOIL_LIGHTS }, uDim: { value: 1 }, uLens: { value: 0 },
  };
  m.defines = { ...m.defines, ['K_' + kind.toUpperCase()]: '' };
  m.customProgramCacheKey = () => 'sticker-' + kind;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <beginnormal_vertex>', 'vec3 pP=position,objectNormal=vec3(0,0,1),pT=vec3(1,0,0),pB=vec3(0,1,0); peel(pP,objectNormal,pT,pB); vT=normalize(normalMatrix*pT); vB=normalize(normalMatrix*pB); vP=position.xy;')
      .replace('#include <begin_vertex>', 'vec3 transformed=pP;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uData,uMap2,uData2; uniform vec3 uL[4]; uniform float uDim,uLens; varying vec3 vT,vB; varying vec2 vP; ${HOLO}`)
      .replace('#include <map_fragment>', `
      vec4 art=texture2D(map,vMapUv), dat=texture2D(uData,vMapUv); float win=0., rib=0.;
      vec3 T0=normalize(vT),B0=normalize(vB),V0=normalize(vViewPosition);
      #ifdef K_LENS
        // ribs run top to bottom; which picture you see depends on the angle you look through them
        float ribs=vMapUv.x*92.; rib=fract(ribs)-.5;
        float ang=dot(V0,T0)+rib*.05+uLens;
        win=smoothstep(.255,.285,abs(ang))*(1.-smoothstep(.60,.63,abs(ang)));
        vec4 art2=texture2D(uMap2,vMapUv),dat2=texture2D(uData2,vMapUv);
        art=vec4(mix(art.rgb,art2.rgb,win),mix(art.a,art2.a,win)); dat=mix(dat,dat2,win);
      #endif
      diffuseColor*=art; float foil=dat.b, height=dat.g, dirA=dat.r*PI;
      #ifdef K_HOLO
        dirA=texelFetch(uData,ivec2(vMapUv*1023.),0).r*PI; // unfiltered: directions wrap from 180 back to 0
      #endif
      if(!gl_FrontFacing){ diffuseColor.rgb=vec3(.80,.77,.70); foil=0.; }
      float stitch=0.;
      #ifdef K_PATCH
        vec2 sd=vec2(cos(dirA),sin(dirA)), sp=vP*vec2(1.);
        float across=dot(sp,vec2(-sd.y,sd.x))*46.; float row=floor(across);
        float along=dot(sp,sd)*5.+h21(vec2(row,3.))*7.; stitch=fract(across)-.5;
        float gap=smoothstep(.0,.08,fract(along))*smoothstep(1.,.92,fract(along));
        float th=(1.-4.*stitch*stitch); if(gl_FrontFacing) diffuseColor.rgb*=(.45+.62*th)*mix(.7,1.,gap)*(.9+.2*h21(vec2(row,floor(along))));
      #endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;
      #ifdef K_GOLD
        roughnessFactor=.20+.12*(1.-height);
      #else
        roughnessFactor=mix(roughness,.30,foil);
      #endif`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=foil;
      #ifdef K_PATCH
        metalnessFactor=0.;
      #elif !defined(K_GOLD)
        metalnessFactor=foil*.55;
      #endif`)
      .replace('#include <normal_fragment_maps>', `
      if(gl_FrontFacing){
        vec2 e=vec2(1./420.,0.); vec2 g=vec2(0.);
        float amt=.9;
        #ifdef K_GOLD
          amt=2.6; g+=vec2(texture2D(uData,vMapUv+e*1.8,2.2).g-texture2D(uData,vMapUv-e*1.8,2.2).g, texture2D(uData,vMapUv+e.yx*1.8,2.2).g-texture2D(uData,vMapUv-e.yx*1.8,2.2).g)*.8;
        #endif
        #ifdef K_PATCH
          amt=1.8;
        #endif
        g+=vec2(texture2D(uData,vMapUv+e,.6).g-texture2D(uData,vMapUv-e,.6).g, texture2D(uData,vMapUv+e.yx,.6).g-texture2D(uData,vMapUv-e.yx,.6).g);
        #ifdef K_LENS
          g=vec2(-rib*.9,0.);
        #endif
        vec3 dn=-(T0*g.x+B0*g.y)*amt;
        #ifdef K_PATCH
          dn+=(T0*(-sin(dirA))+B0*cos(dirA))*stitch*1.5;
        #endif
        #ifdef K_GOLD
          float br=h21(vec2(floor(dot(vMapUv,vec2(-sin(dirA),cos(dirA)))*900.),1.))-.5; dn+=(T0*(-sin(dirA))+B0*cos(dirA))*br*.10;
        #endif
        normal=normalize(normal+dn);
      }`)
      .replace('#include <opaque_fragment>', `
      if(foil>.02){
        vec3 V=V0; vec3 G=T0*cos(dirA)+B0*sin(dirA),P=B0*cos(dirA)-T0*sin(dirA);
        #ifdef K_HOLO
          vec3 h=grating(V,G,P,1500.,2.6);
          h=max(h-.12,0.); outgoingLight=outgoingLight*mix(1.,.34,foil)+h*foil*mix(vec3(1.),art.rgb,.3)*1.15;
        #endif
        #ifdef K_LENS
          vec3 h=grating(V,G,P,1350.,2.0); outgoingLight+=h*foil*art.rgb*.55;
        #endif
        #ifdef K_GOLD
          outgoingLight+=grating(V,G,P,1500.,6.)*vec3(1.,.72,.3)*.10;
        #endif
        #ifdef K_GLITTER
          vec3 sum=vec3(0.);
          for(int L=0;L<3;L++){ float sc=L==0?64.:L==1?104.:170.; vec2 q=vMapUv*sc+float(L)*17.3; vec2 id=floor(q),fr=fract(q)-.5;
            float r1=h21(id),r2=h21(id+41.7),r3=h21(id+91.1);
            vec2 off=(vec2(r2,r3)-.5)*.4; float a=r1*6.283, ca=cos(a),sa=sin(a); vec2 pp=mat2(ca,-sa,sa,ca)*(fr-off);
            float hex=max(abs(pp.x)*.866+abs(pp.y)*.5,abs(pp.y)); float flake=smoothstep(.36,.29,hex);
            vec3 fn=normalize(cross(T0,B0)+T0*(r2-.5)*.95+B0*(r3-.5)*.95); float sp=0.;
            for(int i=0;i<4;i++) sp+=pow(max(dot(fn,normalize(uL[i]+V)),0.),220.);
            vec3 tint=mix(art.rgb,.55+.45*cos(6.283*(r1+vec3(0.,.33,.67))),.5);
            sum+=flake*(tint*.10*(.5+r3)+tint*sp*7.); }
          outgoingLight+=sum*foil;
        #endif
      }
      outgoingLight*=uDim;
      #include <opaque_fragment>`);
  };
  return m;
}

/* ---------------------------------------------------------------- the plate */
export function plateMaterial(steel, front, back, W, H) {
  const m = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: .3, clearcoat: .35, clearcoatRoughness: .18 });
  const u = m.userData.u = {
    uOld: { value: steel.a.texture }, uNew: { value: steel.b.texture }, uFront: { value: front }, uBack: { value: back },
    uHalf: { value: new THREE.Vector2(W / 2, H / 2) }, uSweep: { value: 1.2 }, uDim: { value: 1 }, uRaw: { value: 1 },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vON,vTx,vTy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vON=normal; vTx=normalize(normalMatrix*vec3(1,0,0)); vTy=normalize(normalMatrix*vec3(0,1,0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO,vON,vTx,vTy; uniform sampler2D uOld,uNew,uFront,uBack; uniform vec2 uHalf; uniform float uSweep,uDim,uRaw;
      float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      // engraving: red = depth, green = white paint, blue = black paint
      vec4 cut(vec2 uv,float side,float b){ return side>0.?texture2D(uFront,uv,b):texture2D(uBack,vec2(1.-uv.x,uv.y),b); }`)
      .replace('#include <map_fragment>', `
      vec2 puv=vO.xy/uHalf*.5+.5; float side=sign(vON.z); float flat_=smoothstep(.9,.99,abs(vON.z));
      vec2 suv=side>0.?puv:vec2(1.-puv.x,1.-puv.y);
      vec4 oldC=texture2D(uOld,suv), newC=texture2D(uNew,suv);
      oldC=mix(oldC,vec4(vec3(.56,.55,.53)*(.9+.16*nn(vO.xy*vec2(140.,4.))),.24),uRaw);
      float edge=uSweep*(2.*uHalf.y+3.)-uHalf.y-1.5, wob=(nn(vO.xy*1.6)-.5)*1.1+(nn(vO.xy*5.)-.5)*.3, sd=vO.y+wob-edge;
      vec3 metal=mix(newC.rgb,oldC.rgb,smoothstep(-.1,.1,sd)); float plateRough=mix(newC.a,oldC.a,smoothstep(-.1,.1,sd));
      float glow=exp(-abs(sd)*(sd>0.?5.:1.7))*step(uSweep,.999)*step(.001,uSweep);
      // worn, bright metal along the bevel
      vec2 q=abs(vO.xy)-(uHalf-.32); float ed=length(max(q,0.))+min(max(q.x,q.y),0.)-.32;
      float wear=smoothstep(-.075,-.01,ed+(nn(vO.xy*9.)-.6)*.09+(nn(vO.xy*30.)-.5)*.03);
      wear=max(wear,1.-flat_);
      float scr=smoothstep(.972,.985,nn(vec2(dot(vO.xy,vec2(.83,.55))*70.,dot(vO.xy,vec2(-.55,.83))*1.3)))*.35;
      metal=mix(metal,vec3(.80,.77,.71),clamp(wear*.9+scr,0.,1.));
      vec4 ct=cut(puv,side,-.4)*flat_;
      metal*=1.-.8*ct.r*(1.-ct.g); metal=mix(metal,vec3(.93,.91,.86),ct.g); metal=mix(metal,vec3(.012),ct.b);
      float paint=max(ct.g,ct.b); diffuseColor.rgb=metal;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(plateRough-.03+.05*nn(vO.xy*vec2(3.,2.))+.10*wear,.5,paint);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=1.-paint;')
      .replace('#include <normal_fragment_maps>', `
      { vec2 e=vec2(1./1100.,0.),f=vec2(0.,1./1700.);
        vec2 g=vec2(cut(puv+e,side,0.).r-cut(puv-e,side,0.).r,cut(puv+f,side,0.).r-cut(puv-f,side,0.).r)*flat_;
        float br=nn(vO.xy*vec2(260.,3.))-.5;
        normal=normalize(normal+(normalize(vTx)*g.x+normalize(vTy)*g.y)*mix(1.3,.35,ct.g)+normalize(vTx)*br*.035*flat_); }`)
      .replace('#include <opaque_fragment>', `
      outgoingLight+=glow*(vec3(1.5,.30,.0)+vec3(2.6,1.7,.35)*pow(glow,5.))*flat_; outgoingLight*=uDim;
      #include <opaque_fragment>`);
  };
  return m;
}
