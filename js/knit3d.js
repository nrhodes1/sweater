// Turns stitch loops + yarn into textures (normal, height, strand, owner) and the materials that wear them.
import * as THREE from 'three';
const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const bakeMat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
  uniforms: { uTile: { value: new THREE.Vector2() }, uR: { value: .25 }, uA: { value: .74 }, uCells: { value: new THREE.Vector2(6, 6) }, uN: { value: 1 }, uW: { value: new THREE.Vector3(1, 0, 0) }, uPly: { value: new THREE.Vector3(3, 2, 2) }, uTw: { value: new THREE.Vector3(3, 3, 3) }, uAmp: { value: new THREE.Vector3(1, 1, 1) }, uLump: { value: new THREE.Vector3() } },
  vertexShader: `in vec3 aC;in vec3 aN;in vec3 aB;in vec4 aO;uniform vec2 uTile;uniform float uR,uA;out vec3 vN,vB,vC;out float vF;flat out vec2 vI;out float vS;
  void main(){float f=aO.x*6.2831853;vN=aN;vB=aB;vF=aO.x;vI=aO.zw;vS=aO.y;vec3 p=aC+uR*(cos(f)*aN+sin(f)*aB);vC=vec3(p.x,p.y/uA,aC.z);gl_Position=vec4(p.x/uTile.x*2.-1.,p.y/uTile.y*2.-1.,-p.z*.3,1.);}`,
  fragmentShader: `precision highp float;in vec3 vN,vB,vC;in float vF,vS;flat in vec2 vI;uniform float uR,uA,uN;uniform vec2 uCells;uniform vec3 uW,uPly,uTw,uAmp,uLump;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;${NOISE}
  void main(){float f=vF*6.2831853;vec3 N=normalize(cos(f)*vN+sin(f)*vB),T=normalize(cross(vN,vB)),P=normalize(cross(T,N));
    // which yarn, then which ply inside it
    float k=0.,q,sl=0.,ply,tw,amp,ao=1.,lump;vec2 I=mod(vI,uCells);float L=I.x+vS,ph=h11(I.y*3.7+1.);float t1=floor(uCells.x*1.3+.5)/uCells.x;float wob=.55*sin(6.2831853*(L/uCells.x*2.+ph*3.))+.35*sin(6.2831853*(L/uCells.x*5.+ph*7.));float a=fract(vF+L*t1+ph+wob);
    if(uN<1.5){q=fract(vF*uPly.x+vS*uTw.x);ply=uPly.x;tw=uTw.x;amp=uAmp.x;lump=uLump.x;}
    else{float c=0.,w;w=uW.x;if(a>uW.x){k=1.;c=uW.x;w=uW.y;}if(a>uW.x+uW.y){k=2.;c=uW.x+uW.y;w=uW.z;}float g=(a-c)/w;ply=k<.5?uPly.x:k<1.5?uPly.y:uPly.z;tw=k<.5?uTw.x:k<1.5?uTw.y:uTw.z;amp=k<.5?uAmp.x:k<1.5?uAmp.y:uAmp.z;lump=k<.5?uLump.x:k<1.5?uLump.y:uLump.z;
      sl=2.*g-1.;q=fract(g*max(1.,floor(ply*.5+.5))+vS*tw);N=normalize(N+normalize(P-T*uR*6.28*.35)*sl*1.05);ao*=1.-.55*pow(abs(sl),4.);}
    float m=2.*q-1.;if(ply>1.5){vec3 G=normalize(P*ply-T*tw*uR*3.);N=normalize(N+G*m*1.15*amp);ao*=1.-.6*pow(abs(m),5.)*amp;}
    float fa=vF*(ply*9.+7.)+vS*tw*9.,n1=vn(vec2(fa*2.,vS*5.+k*9.+vI.y*3.)),n2=vn(vec2(fa*5.+9.,vS*11.+vI.x*5.));
    N=normalize(N+P*((n1-.5)*.34+(n2-.5)*.3));
    if(lump>.01){float l=vn(vec2(vS*4.+vI.x*4.,vF*4.+vI.y*7.)),l2=vn(vec2(vS*4.+vI.x*4.+.2,vF*4.+vI.y*7.)),l3=vn(vec2(vS*4.+vI.x*4.,vF*4.+.2+vI.y*7.));N=normalize(N+lump*(T*(l-l2)+P*(l-l3))*5.);ao*=1.-lump*.4*(1.-l);}
    if(N.z<0.05)N=normalize(vec3(N.xy,.05));
    float z=vC.z+uR*(cos(f)*vN.z+sin(f)*vB.z);vec2 cell=floor(vC.xy);
    o0=vec4(N.xy*.5+.5,clamp((z+1.)/3.,0.,1.),1.);o1=vec4(k>.5&&k<1.5?1.:0.,k>1.5?1.:0.,ao*(.82+.36*(n1*.6+n2*.4)),1.);o2=vec4((vI-cell+8.)/16.,vS,1.);}`
});
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bakeScene = new THREE.Scene(), bakeMesh = new THREE.Mesh(new THREE.BufferGeometry(), bakeMat); bakeMesh.frustumCulled = false; bakeScene.add(bakeMesh);

function tubes(pat, A) {
  const { lines, per } = Stitches.loops(pat, { aspect: A }); if (pat.down) for (const L of lines) for (let i = 0; i < L.length; i += 6) { L[i] = pat.w - L[i]; L[i + 1] = pat.h - L[i + 1]; L[i + 3] = pat.w - 1 - L[i + 3]; L[i + 4] = pat.h - 1 - L[i + 4] } // worked from the shoulder down: the same fabric turned around
  const SD = 9, C = [], N = [], B = [], O = [], I = []; let base = 0; const v = [], w = pat.w;
  for (const L of lines) { const n = L.length / 6;
    let rings = 0, prevT = -1; const links = [];
    const ring = (k, t, src) => { const g = (q, c) => L[Math.max(0, Math.min(n - 1, q)) * 6 + c], tx = g(k + 1, 0) - g(k - 1, 0), ty = (g(k + 1, 1) - g(k - 1, 1)) * A, tz = g(k + 1, 2) - g(k - 1, 2), l = Math.hypot(tx, ty, tz) || 1, q = [tx / l, ty / l, tz / l]; let nx = -q[0] * q[2], ny = -q[1] * q[2], nz = 1 - q[2] * q[2]; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; const b = [q[1] * nz - q[2] * ny, q[2] * nx - q[0] * nz, q[0] * ny - q[1] * nx];
      for (let s = 0; s <= SD; s++) { C.push(g(k, 0), g(k, 1) * A, g(k, 2)); N.push(nx, ny, nz); B.push(...b); O.push(s / SD, t, g(src, 3), g(src, 4)) } return rings++ };
    for (let k = 0; k < n; k++) { const t = L[k * 6 + 5]; if (k && t < prevT) links.push([rings - 1, ring(k, 1, k - 1)]); const id = ring(k, t, k); if (k && t > prevT) links.push([id - 1, id]); prevT = t }
    for (const [p, q] of links) for (let s = 0; s < SD; s++) { const a = base + p * (SD + 1) + s, c = base + q * (SD + 1) + s; I.push(a, a + 1, c, a + 1, c + 1, c) } base += rings * (SD + 1) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(C.length), 3)); geo.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('aN', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3)); geo.setAttribute('aO', new THREE.Float32BufferAttribute(O, 4)); geo.setIndex(I); return geo;
}
// yarn: {R, strands:[{w, ply, twist, amp, lump}]}, A = row height / stitch width
export function bakeTile(renderer, pat, yarn, A, size) {
  // Short patterns are repeated so no two neighbours are identical.
  let P = pat; const marl = yarn.strands.length > 1, mw = marl ? 20 : 6; if (pat.w < mw) { const m = Math.ceil(mw / pat.w); P = { ...P, w: pat.w * m, rows: pat.rows.map(r => r.repeat(m)), cross: [].concat(...Array.from({ length: m }, (_, i) => pat.cross.map(c => ({ ...c, c: c.c + i * pat.w })))) } }
  if (P.h < mw) { const m = Math.ceil(mw / P.h), h = P.h; P = { ...P, h: h * m, rows: [].concat(...Array(m).fill(P.rows)), cross: [].concat(...Array.from({ length: m }, (_, i) => P.cross.map(c => ({ ...c, r: c.r + i * h })))) } }
  const W = P.w, H = P.h * A, s = size / Math.max(W, H), tw = Math.min(size, Math.max(64, Math.round(W * s))), th = Math.min(size, Math.max(64, Math.round(H * s)));
  const rt = new THREE.WebGLMultipleRenderTargets(tw, th, 3, { type: THREE.UnsignedByteType, depthBuffer: true });
  rt.texture.forEach((t, i) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; if (i < 2) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()) } else { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter } });
  const u = bakeMat.uniforms, S = yarn.strands, tot = S.reduce((a, b) => a + b.w, 0), v3 = (f, d) => new THREE.Vector3(...[0, 1, 2].map(i => S[i] ? f(S[i]) : d));
  u.uTile.value.set(W, H); u.uCells.value.set(P.w, P.h); u.uR.value = yarn.R; u.uA.value = A; u.uN.value = S.length; u.uW.value = v3(s => s.w / tot, 0); u.uPly.value = v3(s => s.ply, 1); u.uTw.value = v3(s => s.twist, 1); u.uAmp.value = v3(s => s.amp, 1); u.uLump.value = v3(s => s.lump || 0, 0);
  bakeMesh.geometry.dispose(); bakeMesh.geometry = tubes(P, A);
  const old = renderer.getRenderTarget(), cc = new THREE.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc); renderer.setClearColor(0, 0); const ac = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(bakeScene, quadCam); renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); renderer.autoClear = ac;
  return { rt, lace: pat.cat === 'Lace', w: P.w, h: P.h, A, px: tw / P.w, dispose() { rt.dispose() } };
}
let fuzzTex;
export function fuzz() { // hairs: brightness is how far each point of a hair stands off the cloth
  if (fuzzTex) return fuzzTex; const c = document.createElement('canvas'), n = 1024; c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.lineCap = 'round'; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4200; i++) { let x = r() * n, y = r() * n, a = r() * 6.28, L = 24 + r() * 70, k = (r() - .5) * .16, m = 90 + r() * 165; for (let q = 0; q < L; q += 3) { const b = Math.round(m * Math.min(1, q / L * 1.6 + .1)); g.strokeStyle = `rgb(${b},${b},${b})`; g.lineWidth = 1.5; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (x + ox < -9 || x + ox > n + 9 || y + oy < -9 || y + oy > n + 9) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * 3.4, y + oy + Math.sin(a) * 3.4); g.stroke() } x += Math.cos(a) * 3; y += Math.sin(a) * 3; a += k + (r() - .5) * .2 } }
  fuzzTex = new THREE.CanvasTexture(c); fuzzTex.wrapS = fuzzTex.wrapT = THREE.RepeatWrapping; fuzzTex.generateMipmaps = true; fuzzTex.minFilter = THREE.LinearMipmapLinearFilter; fuzzTex.anisotropy = 4; return fuzzTex;
}
export const flat = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t })();
const COMMON = `
uniform vec4 uGauge; // stitches per cm, first stitch, rows per cm, first row
uniform vec4 uReg;   // row min, row max, stitch min, stitch max
uniform vec4 uEdge;  // edge min, edge max (stitches from the edge), use edge as x, stitch parity
uniform vec4 uYoke;  // on, top row count, count of bands, rows total
uniform vec2 uBand[8]; // yoke: row where a stitch count begins, stitch count
uniform vec4 uClip;  // row min, row max, glow min, glow max
uniform sampler2D uChart;uniform vec4 uCh; // width, height, x offset, on
uniform vec3 uPal[24]; // 6 colors × 4 strands
uniform vec4 uTone; // heather, tweed, variegation, sheen
uniform vec3 uVar[4];uniform float uRowLen;uniform vec3 uGlow;
vec2 stitchAt(vec3 a){float y=a.y*uGauge.z+uGauge.w,x;if(uYoke.x>.5){float n=uBand[0].y;for(int i=1;i<8;i++)if(float(i)<uYoke.z&&y>=uBand[i].x)n=uBand[i].y;x=a.x*n;}else if(uEdge.z>.5)x=a.z*uGauge.x;else x=a.x*uGauge.x+uGauge.y;return vec2(x,y);}
bool outside(vec2 st,vec3 a){float e=a.z*abs(uGauge.x);return st.y<uReg.x||st.y>=uReg.y||st.x<uReg.z||st.x>=uReg.w||e<uEdge.x||e>=uEdge.y||st.y<uClip.x||st.y>=uClip.y;}
int slotAt(vec2 c){if(uCh.w<.5)return 0;return int(texelFetch(uChart,ivec2(int(mod(c.x+uCh.z,uCh.x)),int(clamp(c.y,0.,uCh.y-1.))),0).r*255.+.5);}
`;
const TINT = `
vec3 yarnColor(vec2 cell,float s,vec2 k,float far){int slot=slotAt(cell);vec3 c0=uPal[slot*4];
  float L=(cell.y*uRowLen+(mod(cell.y,2.)<.5?cell.x:uRowLen-cell.x)+s);
  if(uTone.z>0.&&slot==0){float q=L/uVar[3].x,i=floor(q),f=smoothstep(.35,.65,fract(q));float a=h11(i+3.),b=h11(i+4.);vec3 A=a<.34?uVar[0]:a<.67?uVar[1]:uVar[2],B=b<.34?uVar[0]:b<.67?uVar[1]:uVar[2];c0=mix(c0,mix(A,B,f),uTone.z);}
  vec3 c=c0*(1.-k.x-k.y)+uPal[slot*4+1]*k.x+uPal[slot*4+2]*k.y;
  float r=h21(cell+.5);c*=1.+(r-.5)*.1;
  if(uTone.x>0.)c*=1.+uTone.x*(vn(vec2(L*2.3,cell.y*7.))-.5)*1.1*(1.-.6*far);
  if(uTone.y>0.){float n=h21(vec2(floor(L*2.6),cell.y+5.));if(n>1.-uTone.y*.1){float w=h11(n*917.);vec3 t=w<.33?vec3(.86,.8,.66):w<.6?vec3(.5,.16,.09):w<.8?vec3(.1,.13,.2):vec3(.62,.45,.12);c=mix(c,t,.85*(1.-.5*far));}}
  return c;}`;
const blank = () => ({ uGauge: { value: new THREE.Vector4(1, 0, 1, 0) }, uReg: { value: new THREE.Vector4(-1e5, 1e5, -1e5, 1e5) }, uEdge: { value: new THREE.Vector4(-1e5, 1e5, 0, 0) }, uYoke: { value: new THREE.Vector4() }, uBand: { value: Array.from({ length: 8 }, () => new THREE.Vector2()) }, uClip: { value: new THREE.Vector4(-1e5, 1e5, 1e6, 1e6) }, uChart: { value: flat }, uCh: { value: new THREE.Vector4(1, 1, 0, 0) }, uPal: { value: Array.from({ length: 24 }, () => new THREE.Color('#999')) }, uTone: { value: new THREE.Vector4() }, uVar: { value: Array.from({ length: 4 }, () => new THREE.Vector3(9, 0, 0)) }, uRowLen: { value: 100 }, uGlow: { value: new THREE.Color(0) } });
export function knitMaterial(tile, q = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, side: q.double ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.DoubleSide }), u = m.userData.u = { ...blank(), t0: { value: null }, t1: { value: null }, t2: { value: null }, uT: { value: new THREE.Vector4() }, uBack: { value: .55 }, uHole: { value: 1 }, uSteps: { value: q.steps || 14 }, uRelief: { value: q.relief ?? .5 } };
  m.userData.tile = t => { u.t0.value = t.rt.texture[0]; u.t1.value = t.rt.texture[1]; u.t2.value = t.rt.texture[2]; u.uHole.value = t.lace ? 1 : 0; u.uT.value.set(t.w, t.h, t.A, t.px) }; if (tile) m.userData.tile(tile);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aFab;varying vec3 vFab;varying vec3 vWP;uniform sampler2D t0;uniform vec4 uT;uniform float uRelief;${COMMON}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position;vFab=aFab;{vec2 st=stitchAt(aFab);if(!outside(st,aFab)||true){vec4 g=textureLod(t0,st/uT.xy,max(0.,log2(uT.w)+.3));float z=g.a>.05?g.z/g.a*3.-1.:0.;float jn=smoothstep(.3,2.5,min(min(abs(st.y-uReg.x),abs(st.y-uReg.y)),min(abs(st.x-uReg.z),abs(st.x-uReg.w))));if(uEdge.x>-1e4||uEdge.y<1e4){float e=aFab.z*abs(uGauge.x);jn*=smoothstep(.2,1.6,min(abs(e-uEdge.x),abs(e-uEdge.y)));}transformed+=normalize(normal)*z*jn*uRelief/abs(uGauge.x)*.6;}}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvWP=-mvPosition.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFab;varying vec3 vWP;uniform sampler2D t0,t1,t2;uniform vec4 uT;uniform float uSteps,uHole,uBack;${NOISE}${COMMON}${TINT}\nvec3 kN;float kAO,kFar;`)
      .replace('#include <map_fragment>', `
      vec2 st=stitchAt(vFab);if(outside(st,vFab))discard;
      vec3 gN=normalize(vNormal);if(!gl_FrontFacing)gN=-gN;
      vec3 dpx=dFdx(-vWP),dpy=dFdy(-vWP);vec2 dx=dFdx(vFab.xy),dy=dFdy(vFab.xy);if(uYoke.x>.5||uEdge.z>.5){dx=dFdx(st);dy=dFdy(st);if(length(dx)>3.||length(dy)>3.){dx=dy=vec2(.3);}}else{dx*=uGauge.xz;dy*=uGauge.xz;}
      vec3 r1=cross(dpy,gN),r2=cross(gN,dpx);float dt=dot(dpx,r1);vec3 T=(r1*dx.x+r2*dy.x),B=(r1*dx.y+r2*dy.y);float sgd=dt<0.?-1.:1.;T=normalize(T*sgd);B=normalize(B*sgd-T*dot(T,B*sgd)*.5);
      vec2 gx=dx/uT.xy,gy=dy/uT.xy;float ppx=1./max(length(vec2(dx.x,dy.x)),1e-4);kFar=1.-smoothstep(5.,16.,ppx);
      vec2 uv=st/uT.xy;vec2 st2=st;float wall=0.;
      if(ppx>14.){vec3 V=normalize(vWP);vec3 vt=vec3(dot(V,T),dot(V,B),max(.28,dot(V,gN)));vec2 par=vt.xy/vt.z*vec2(1.,1./uT.z);float n=ppx>60.?uSteps*1.6:uSteps,top=1.3,bot=-.75,z=top,dz=(top-bot)/n;vec2 p=st+par*(-top)*-1.;p=st+par*top;float hz=-1.,pz=top,ph=-1.;
        for(float i=0.;i<30.;i++){if(i>=n)break;vec4 g=textureLod(t0,p/uT.xy,ppx>uT.w?0.:0.);hz=g.a>.5?g.z*3.-1.:-1.;if(hz>=z)break;pz=z;ph=hz;z-=dz;p=st+par*z;}
        float lo=z,hi=pz;for(int i=0;i<5;i++){float md=.5*(lo+hi);vec4 g=textureLod(t0,(st+par*md)/uT.xy,0.);float q=g.a>.5?g.z*3.-1.:-1.;if(q>=md)lo=md;else hi=md;}z=lo;wall=smoothstep(.12,.4,textureLod(t0,(st+par*z)/uT.xy,0.).z*3.-1.-z)*smoothstep(14.,24.,ppx);st2=mix(st,st+par*z,smoothstep(14.,24.,ppx));uv=st2/uT.xy;}
      vec4 g0=textureGrad(t0,uv,gx,gy),g1=textureGrad(t1,uv,gx,gy);bool gap=g0.a<.42;if(gap){if(uHole>.5||ppx>uT.w*.0+1e5)discard;g0=vec4(.5,.5,.2,1.);g1=vec4(0.,0.,.25,1.);}
      vec4 g2=textureLod(t2,uv,0.);vec2 n2=g0.xy/g0.a*2.-1.;vec3 nt=vec3(n2,sqrt(max(.04,1.-dot(n2,n2))));kN=normalize(T*nt.x+B*nt.y+gN*nt.z);
      vec2 cell=floor(st2)+(ppx>7.&&g2.a>.5?floor(g2.xy*16.-8.+.5):vec2(0.));vec2 sk=g1.xy/g1.a;
      vec4 gm=textureLod(t0,uv,max(0.,log2(uT.w)-.6));float hh=g0.z/g0.a,hm=gm.z/max(gm.a,.1);kAO=clamp(.72+(hh-hm)*4.2,.18,1.12)*mix(1.,g1.z/g1.a,.95);kAO*=mix(1.,smoothstep(.3,1.,g0.a),kFar*.5);if(gap)kAO=.3;kAO*=1.-.65*wall;
      vec3 yc=yarnColor(cell,g2.z,sk,kFar);diffuseColor.rgb=yc*mix(kAO,1.,.12);if(!gl_FrontFacing)diffuseColor.rgb*=uBack;`)
      .replace('#include <normal_fragment_maps>', `normal=kN;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);reflectedLight.indirectDiffuse*=mix(.55,1.,clamp(kAO,0.,1.));reflectedLight.indirectDiffuse+=diffuseColor.rgb*(pow(1.-nv,2.5)*uTone.w*.55+.03);float gl=step(uClip.z,vFab.y*uGauge.z+uGauge.w)*step(vFab.y*uGauge.z+uGauge.w,uClip.w);reflectedLight.indirectDiffuse+=uGlow*gl;}`);
  };
  m.customProgramCacheKey = () => 'knit3'; return m;
}
export function fuzzMaterial(level, n) { // one shell of loose fiber
  const u = { ...blank(), uF: { value: fuzz() }, uL: { value: new THREE.Vector4(level, n, 1, 0) }, uAmt: { value: .5 }, uHair: { value: 0 }, uLen: { value: .25 }, uHalo: { value: new THREE.Vector4(1, 1, 1, 0) }, uLight: { value: new THREE.Vector3(.4, .6, .7) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aFab;varying vec3 vFab;varying vec3 vN;varying vec3 vV;uniform vec4 uL;uniform float uLen;void main(){vFab=aFab;vec4 p=modelViewMatrix*vec4(position+normal*uLen*(.12+uL.x),1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `precision highp float;varying vec3 vFab,vN,vV;uniform sampler2D uF;uniform vec4 uL,uHalo;uniform float uAmt,uHair;uniform vec3 uLight;${NOISE}${COMMON}${TINT}void main(){vec2 st=stitchAt(vFab);if(outside(st,vFab))discard;vec2 f=vFab.xy;if(uYoke.x>.5)f.x*=100.;float t=texture2D(uF,f/9.+vec2(uL.x*.012)).r*.7+texture2D(uF,f.yx/5.3+.37).r*.45;float a=smoothstep(uL.x*.72+.1-uHair,uL.x*.72+.42-uHair,t)*uAmt*(1.-uL.x*.55);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float nv=abs(dot(N,normalize(vV)));a*=mix(1.5,.55,nv);if(a<.012)discard;vec3 c=mix(yarnColor(floor(st),.5,vec2(0.),1.),uHalo.rgb,uHalo.a);float l=.5+.55*max(0.,dot(N,normalize(uLight)))+.35*pow(1.-nv,2.);gl_FragColor=vec4(c*l*1.05,min(a,.8));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); m.userData.u = u; return m;
}
