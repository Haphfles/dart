// The flat look, drawn like a vector picture: one plain colour to every surface, edges smoothed by the graphics card at the full sharpness of the screen,
// and shadows that are shapes laid on the ground, not pictures of shapes. No after-effects, so it is light. Everything else in the game is shared with the other looks.
import * as THREE from 'three';
import { U, LITE, NOISE, scene, passMat, pass, fsq } from './film/core.js';
import { BUILD } from './film/build.js'; import { HOLD, FAR } from './film/rush.js';
const C = h => new THREE.Color(h), g = v => ({ value: v });
// one set of colours for each time of day, in the order of TIMES. lit, sha: what sun and shade do to a colour. drop: what a shadow does to the ground. cab: the light indoors
const SETS = [
  { hi: '#5f73a6', mid: '#e8988a', lo: '#ffd59c', disc: '#fff4d2', lit: '#ffe9cb', sha: '#8f88bb', fog: '#efb79d', s0: '#6fb0a8', s1: '#4a8a9c', s2: '#386c8c', foam: '#ffeeda', drop: '#a296c6', cab: '#8f86a8', cloud: '#ffe3c2', d0: '#86dcd2', d1: '#3aa6b8', d2: '#1c6a90' },
  { hi: '#101a3a', mid: '#1f2d5c', lo: '#3d4d88', disc: '#f6f0d6', lit: '#8796d6', sha: '#444f90', fog: '#2b3869', s0: '#2c5a84', s1: '#1f446f', s2: '#17335c', foam: '#90a6d8', drop: '#8189bc', cab: '#6c70a0', cloud: '#2e3c72', d0: '#3f86ac', d1: '#1f5588', d2: '#122f5c' },
  { hi: '#8ab6d4', mid: '#f4c8c0', lo: '#ffe8c8', disc: '#fff8e2', lit: '#fff2e2', sha: '#a2a5d2', fog: '#f2d2c8', s0: '#93ccc5', s1: '#69abb8', s2: '#4f8fab', foam: '#fff8ee', drop: '#b2aed6', cab: '#a7a3c0', cloud: '#fff3e6', d0: '#a6e6da', d1: '#57b3c0', d2: '#2f80a2' },
  { hi: '#55a7da', mid: '#93cde9', lo: '#dcf0f2', disc: '#fffbe6', lit: '#ffffff', sha: '#a0b2da', fog: '#cfe7ee', s0: '#6bcbc1', s1: '#37a3ba', s2: '#2583aa', foam: '#ffffff', drop: '#a5b5dc', cab: '#a9b0c6', cloud: '#ffffff', d0: '#90ecdc', d1: '#36b8c8', d2: '#1a82ac' },
];
export const P = {}; for (const k in SETS[0]) P[k] = g(C(SETS[0][k])); P.glow = g(C('#ffd07a'));
const V = { uPix: g(.001), uNear: g(new THREE.Vector2()), uRay: g(new THREE.Matrix4()) };
const UNI = `uniform vec3 uCamPos,uSunDir,uTorchP,uTorchD,${Object.keys(P).map(k => 'p_' + k).join()}; uniform float uTorchK,uNight,uPix,uDive; `;
const KIT = NOISE + UNI + `
  // the edge between two colours, one dot of the screen wide
  float A(float e,float x){ float w=fwidth(x)*.7+1e-6; return smoothstep(e-w,e+w,x); }
  float bx(vec2 q,vec2 h,float a){ vec2 d=abs(q)-h; return smoothstep(a,-a,max(d.x,d.y)); }
  vec3 C3(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  // the sea: three plain blues, and one white line along the shore
  vec3 sea(float sd,vec2 q,float slope){ float b=sd+sin(q.x*.021+uTime*.11)*1.6+sin(q.y*.027-uTime*.09)*1.6; vec3 c=mix(mix(p_s2,p_s1,A(-46.,b)),p_s0,A(-13.,b)); float l=sd+3.4+1.1*sin(uTime*.45+q.x*.012+q.y*.01); return mix(c,p_foam,(1.-A(.55,abs(l)))*.8*smoothstep(3.,.6,fwidth(sd))*slope); }
  vec3 tone(vec3 c,vec3 n,vec3 w){ float nl=dot(n,uSunDir),a=
  #ifdef PLANE
    step(.0,nl)*(.62+.38*smoothstep(.0,.8,nl)); vec3 k=mix(p_sha*(1.+.10*n.x-.12*n.z+.14*max(0.,n.y)),p_lit,a);
  #else
    A(.0,nl)*.66+A(.42,nl)*.34; vec3 k=mix(p_sha,p_lit,a);
  #endif
    if(uTorchK>0.&&uNight>.7){ vec3 d=w-uTorchP; float l=length(d),q=dot(d,uTorchD)/l; k=mix(k,vec3(1.,.90,.68),(A(.962,q)*.55+A(.985,q)*.3)*smoothstep(190.,60.,l)*step(1.,l)); } return c*k; }
float caus(vec3 w){ vec2 p=w.xz+uSunDir.xz/max(.3,uSunDir.y)*-w.y; p+=.5*vec2(vq(p*.7+uTime*.3),vq(p*.7+9.-uTime*.26)); float a=1.-abs(vq(p*.62+uTime*.24)*2.-1.),b=1.-abs(vq(p*.95-vec2(.21,.17)*uTime+7.)*2.-1.); return a*b; } 
  // the sea from inside: plain bands of blue, pale above and dark below. Things take on its colour the further off they are
  vec3 brine(vec3 r){ float y=r.y*3.2+1.4,f=floor(y),w=fwidth(y)*.7+1e-4,t=clamp((f+smoothstep(1.-w,1.,y-f))/4.,0.,1.); return t<.5?mix(p_d2,p_d1,t*2.):mix(p_d1,p_d0,t*2.-1.); }
  vec3 sub(vec3 c,float l,vec3 r,vec3 n,vec3 w){ float q=w.y<0.?A(.60,caus(w))*smoothstep(.25,.6,n.y)*smoothstep(.5,.1,fwidth(w.x)+fwidth(w.z)):0.; c=c*mix(vec3(1.),vec3(.66,.95,1.),smoothstep(0.,-5.,w.y))*(1.+.42*q); return mix(c,brine(r),1.-exp(-max(0.,l-2.)/30.)); }
  vec3 far(vec3 c,float l){ return mix(c,p_fog,.86*(1.-exp(-max(0.,l-260.)/3600.))); }
`;
const OUT = 'layout(location=0) out highp vec4 oC; in vec3 vW,vN; ', END = a => ` oC=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),${a}); }`;
// where a shadow lands: down along the sun's ray until it meets the ground. In the distance it is drawn in, so that it never pops
const DROP = far => `uniform sampler2D tTop; uniform vec2 uWH; uniform vec3 uSunDir; vec3 drop(vec3 w){ vec2 s=uSunDir.xz/max(uSunDir.y,.27*length(uSunDir.xz)+.02); float d=length(w-uCamPos); s*=smoothstep(${far}.,${far * .7}.,d); vec2 q=w.xz; float g=max(0.,textureLod(tTop,q/uWH+.5,0.).g); for(int i=0;i<3;i++){ q=w.xz-s*max(0.,w.y-g); g=max(0.,textureLod(tTop,q/uWH+.5,0.).g); } vec3 o=vec3(q.x,g,q.y),v=uCamPos-o; float l=length(v); return o+v/l*min(l*.5,.35+l*.007); } `;
const SHADE = 'layout(location=0) out highp vec4 oC; uniform vec3 p_drop; void main(){ oC=vec4(pow(p_drop,vec3(1./2.2)),1.); }';
const all = u => { const o = { ...U, ...V, ...u }; for (const k in P) o['p_' + k] = P[k]; return o; }, ST = ref => ({ stencilWrite: true, stencilRef: ref, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
const CAST = { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementStencilOp };
// the plain version of a material made with make(). s: what make() was given. s.flat: GLSL that says which colour it is (c), what it gives off itself (e), and with k=1. that no light falls on it
export function flatOf(s, ground) { const own = s.own ? ' if(uNear.x<0.){ float z=(viewMatrix*vec4(vW,1.)).z; gl_Position.z=(uNear.x*z+uNear.y)*.006-.994*gl_Position.w; }' : '', head = (s.head || '') + (s.own ? ' uniform vec2 uNear;' : ''), v = (end, pre = '', last = '') => NOISE + `uniform vec3 uCamPos,uCamF; uniform vec2 uWind; uniform vec4 uGrow; uniform float uLaid,uNight; out vec3 vW,vN; ${pre} ${head}\n void main(){ vec3 p=position,n=normal; ${s.vert || ''} vW=(modelMatrix*vec4(p,1.)).xyz; vN=mat3(modelMatrix)*n; ${end} gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);${last} }`, uniforms = all(s.uniforms), defines = { FRAG: 1, ...(s.plane ? { PLANE: 1 } : {}) };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: s.side ?? THREE.FrontSide, uniforms, defines, ...ST(ground ? 0 : 1), vertexShader: v('', '', own), fragmentShader: KIT + OUT + (s.fdecl ?? s.decl ?? '') + `\n void main(){ vec3 n=normalize(vN),c=vec3(.5),e=vec3(0.),r=uCamPos-vW; float dist=length(r),k=0.,px=sqrt(length(dFdx(vW))*length(dFdy(vW))); ${s.side === THREE.DoubleSide ? 'if(dot(n,r)<0.) n=-n; ' : ''}${s.flat} vec3 o=mix(tone(c,n,vW),c,k)+e; ${s.raw ? '' : 'o=uDive>.5?sub(o,dist,-r/dist,n*(1.-k),vW):far(o,dist);'}` + END(s.own ? HOLD : FAR) });
  m.userData.cast = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, defines, vertexShader: v('vW=drop(vW);', DROP(s.reach || 900)), fragmentShader: SHADE, ...CAST }); return m; }
export function flatHouse() { const pre = NOISE + UNI + 'vec2 burnAt(vec2 p){ return vec2(0.); } ', uniforms = all(), v = BUILD.vert, defines = { FRAG: 1, INST: 1, PLANE: 1 }, far = LITE ? 480 : 1000;
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, defines, ...ST(1), vertexShader: pre + v, fragmentShader: KIT + OUT + `in vec4 vU; flat in vec4 vP;
    void main(){ vec3 n=normalize(vN),c,e=vec3(0.),r=uCamPos-vW; float dist=length(r),px=sqrt(length(dFdx(vW))*length(dFdy(vW))); if(dot(n,r)<0.) n=-n; int part=int(vP.x+.5),kd=int(vP.y+.5); vec2 u=vU.xy; float L=vU.z,HH=vU.w,s1=fract(vP.z*.0371),s3=fract(vP.z*.1733); bool big=kd==4||kd==7||kd==11||HH>15.;
      if(part==1) c=big?C3(150.,156.,166.):s1<.5?C3(196.,104.,78.):s1<.78?C3(104.,116.,140.):C3(168.,122.,98.); else if(part==2) c=C3(196.,192.,186.); else if(part==3) c=C3(178.,106.,84.);
      else { c=big?(s1<.5?C3(214.,212.,208.):s1<.75?C3(150.,172.,190.):C3(222.,200.,172.)):s1<.40?C3(246.,238.,222.):s1<.58?C3(240.,212.,168.):s1<.70?C3(224.,148.,118.):s1<.84?C3(234.,184.,168.):C3(168.,196.,200.);
        // windows: plain panes, gone before they are too small to draw
        float q0=smoothstep(.75,.30,px); if(part==0&&L>3.&&HH>2.3&&q0>0.){ float sp=big?3.6:3.3,fh=HH/max(1.,floor(HH/3.+.3)),m=max(1.,floor((L-.8)/sp)),cx=(u.x-L*.5)/sp+m*.5,ci=floor(cx),fy=floor(u.y/fh); vec2 q=vec2((fract(cx)-.5)*sp,u.y-(fy+.56)*fh),hf=vec2(big?1.05:.55,min(big?.8:.66,fh*.3)); float w=bx(q,hf,px*.7)*step(0.,ci)*step(ci,m-1.)*step(0.,u.y)*step(u.y,HH-.2)*q0,on=step(h21(vec2(ci,fy)+vP.z),.45)*smoothstep(.25,.6,uNight); c=mix(c,C3(92.,112.,142.),w); e=w*on*p_glow*.95; } }
      vec3 o=far(tone(c,n,vW)*(1.-step(.3,e.r))+e,dist);` + END(FAR) });
  m.userData.cast = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, defines, vertexShader: pre + DROP(far).replace('uniform vec3 uSunDir;', '') + v.replace(/vW=p\+o;/, 'vW=drop(p+o);'), fragmentShader: SHADE, ...CAST }); return m; }

// the sky: seven plain bands, the sun or the moon, and a few clouds cut from paper
const SKY = KIT + `uniform mat4 uRay;
  float S1(float d){ return smoothstep(uPix*.7,-uPix*.7,d); }
  void main(){ vec4 h=uRay*vec4(vUv*2.-1.,1.,1.); vec3 r=normalize(h.xyz/h.w-uCamPos),o; float y=sqrt(max(0.,r.y))*7.,f=floor(y),w=fwidth(y)*.7,t=(f+smoothstep(1.-w,1.,y-f))/6.; t=min(t,1.); o=t<.5?mix(p_lo,p_mid,t*2.):mix(p_mid,p_hi,t*2.-1.);
    if(uDive>.5) o=brine(r); else { { vec3 s=uSunDir; float a=acos(clamp(dot(r,s),-1.,1.)); o=mix(o,mix(o,p_disc,.22),S1(a-.115)*(1.-.5*uNight)); o=mix(o,p_disc,S1(a-.055)); }
    if(uNight>.4&&r.y>.08){ vec3 s=r*46.,i=floor(s); float q=h21(i.xy+i.z*17.13); if(q>.955) o=mix(o,p_foam,S1(length(fract(s)-.5)/46.-.0011)*.9); }
    if(r.y>.02){ float az=atan(r.z,r.x)*1.1140846+uTime*.0016,i=floor(az),el=asin(r.y); i=mod(i,7.); float q=h21(vec2(i,3.)),d=1e3; vec2 p=vec2((fract(az)-.5-(q-.5)*.3)/1.114*cos(el),el-.13-.20*h21(vec2(i,9.))); float z=.55+.6*h21(vec2(i,5.)); p/=z; for(int j=0;j<3;j++){ float b=h21(vec2(i,float(j)+20.)); vec2 c=vec2((float(j)-1.)*.055+(b-.5)*.04,float(j)*.019); float l=.10-.028*float(j); d=min(d,length(vec2(max(abs(p.x-c.x)-l,0.),p.y-c.y))-.0105); } o=mix(o,p_cloud,S1(d*z)*step(.25,q)*.9); } }
    ` + END('.012');

export class Flat {
  constructor(r, cam, post) { this.r = r; this.cam = cam; this.post = post; this.src = g(null); this.copy = passMat('uniform sampler2D t; void main(){ oC=vec4(texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb,1.); }', { t: this.src }); this.on = false; this.k = -1; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; const far = o => { o.frustumCulled = false; o.matrixAutoUpdate = false; return o; };
    this.sky = far(new THREE.Mesh(fsq(), passMat(SKY, all(), {}, { depthTest: true, depthFunc: THREE.LessEqualDepth, vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }' }))); this.sky.renderOrder = 3; }
  size(w, h) { if (this.rt && this.w === w && this.h === h) return; this.rt?.dispose(); this.w = w; this.h = h; this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false, generateMipmaps: false }); this.src.value = this.rt.texture; }
  // changing over: both ways of drawing share every shape, only the paint differs. Whichever is not in use gives its memory back
  set(on) { if (this.on === on) return; this.on = on; if (on) for (const t of [...this.post.all || [], ...this.post.sh.map(s => s.t)]) t.dispose(); else { this.rt?.dispose(); this.rt = null; this.scene.children = []; } }
  // the stand-ins for one thing of the world: [itself in plain paint, its shadow]
  pair(o) { let p = o.userData.flat; if (p !== undefined) return p; const m = o.material.userData; if (!m.flat) return o.userData.flat = null; if (typeof m.flat === 'function') { m.flat = m.flat(); if (m.tweak) Object.assign(m.flat, m.tweak); } const mk = (mat, n) => { const q = new THREE.Mesh(o.geometry, mat); q.matrixAutoUpdate = false; q.matrixWorld = o.matrixWorld; q.frustumCulled = o.frustumCulled; q.renderOrder = n; return q; }, k = o.userData.kind; return o.userData.flat = [mk(m.flat, k === 'ground' ? 1 : 0), o.userData.sl && k !== 'ground' ? mk(m.flat.userData.cast, 2) : null, m.flat.userData.reach || 900]; }
  // get the plain paint ready in the background, so that changing over is instant
  warm() { if (this.on) return; const S = new THREE.Scene(), seen = new Set(); S.matrixWorldAutoUpdate = false; S.children = [this.sky]; for (const o of [...scene.children, ...this.post.decals.children]) if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); const p = this.pair(o); if (p) S.children.push(p[0], ...p[1] ? [p[1]] : []); } this.r.compileAsync(S, this.cam).catch(() => {}); }
  hour(k, dt) { const t = this.k < 0 ? 1 : 1 - Math.exp(-dt * 3), S = (this.cs ||= SETS.map(q => Object.fromEntries(Object.entries(q).map(([a, b]) => [a, C(b)]))))[k]; this.k = k; for (const n in S) P[n].value.lerp(S[n], t); }
  // everything in one go: first what stands, then the ground, then the shadows on it, then the sky wherever nothing was drawn
  render(inside) {
    const r = this.r, cam = this.cam, eye = U.uCamPos.value, A = this.scene.children = [this.sky], near = cam.near, n0 = inside ? .8 : Math.max(near, .5); scene.updateMatrixWorld(); cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(U.uCamF.value); V.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / this.h;
    { const f = 400, n = near; V.uNear.value.set(inside ? (f + n) / (n - f) : 0, 2 * f * n / (n - f)); } cam.near = n0; cam.updateProjectionMatrix(); V.uRay.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    for (const L of [scene.children, inside ? [] : this.post.decals.children]) for (const o of L) { if (!o.visible || !o.isMesh) continue; const p = this.pair(o); if (!p) continue; const own = o.userData.kind === 'train', G = own && o.userData.shell && !o.userData.whole && !(inside && o.userData.first) ? o.userData.shell : o.geometry; p[0].geometry = G; p[0].renderOrder = own && inside ? -1 : p[0].renderOrder < 0 ? 0 : p[0].renderOrder; A.push(p[0]);
      if (p[1] && !o.userData.desk && !U.uDive.value) { const b = G.boundingSphere, e = o.matrixWorld.elements; if (own || !b || Math.hypot(b.center.x + e[12] - eye.x, b.center.z + e[14] - eye.z) - b.radius < p[2]) { p[1].geometry = G; A.push(p[1]); } } }
    r.autoClear = false; r.setRenderTarget(this.rt); r.clear(false, true, true); r.render(this.scene, cam); cam.near = near; cam.updateProjectionMatrix(); const R = this.post.rush; if (R?.k > .004) R.draw(this.rt.texture); else pass(r, this.copy, null); }
}
