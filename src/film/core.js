// The picture engine of Ollphéist (War/src/engine), cut down to what a railway needs. This file: shared uniforms, noise, light and the material factory.
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

const N = 256, r = rng(1337);
export const TAB = new Float32Array(N * N);
{ const G = new Float32Array(N * N); for (let i = 0; i < G.length; i++) G[i] = r();
  // R(x,y)=G(x+37,y+239): lets one bilinear fetch return two z-slices of 3D noise
  var rg = new Float32Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const R = G[((y + 239) & 255) * N + ((x + 37) & 255)]; TAB[y * N + x] = R; rg.set([R, G[y * N + x], 0, 1], (y * N + x) * 4); } }
const texF = new THREE.DataTexture(rg, N, N, THREE.RGBAFormat, THREE.FloatType);
texF.wrapS = texF.wrapT = THREE.RepeatWrapping; texF.needsUpdate = true;
const half = new Uint16Array(rg.length); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(rg[i]);
const texH = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
texH.wrapS = texH.wrapT = THREE.RepeatWrapping; texH.minFilter = texH.magFilter = THREE.LinearFilter; texH.needsUpdate = true;

const QS = new URLSearchParams(globalThis.location?.search || '');
export const AIR = true, INDOOR = false, LEAN = false;
// a phone or tablet gets the same land with lighter shading
export const LITE = !QS.has('full') && (QS.has('lite') || !!globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches);
const u = v => ({ value: v });
export const U = {
  uTab: u(texF), uTabL: u(texH), uTime: u(0), uFrame: u(0), uCamPos: u(V3()), uCamF: u(V3()), uRes: u(new THREE.Vector2(1, 1)),
  uSunDir: u(V3(-.80, .56, .10).normalize()), uSunCol: u(V3(22, 20, 17)),
  uSkyA: u(null), uSkyB: u(null), uSkyMix: u(0), uSH: u(Array.from({ length: 9 }, () => V3())),
  uSh0: u(null), uSh1: u(null), uShM0: u(new THREE.Matrix4()), uShM1: u(new THREE.Matrix4()),
  uFlashPos: u(V3()), uFlashCol: u(V3()), uWind: u(new THREE.Vector2(1.6, .7)),
  uWet: u(.45), uSnow: u(0), uRain: u(0), uFall: u(new THREE.Vector2()), uHaze: u(1), uMist: u(1), uNight: u(0), uCv: u(0), uSunR: u(V3(0, 1, 0)), uMoonR: u(V3(0, -1, 0)), uTorchP: u(V3()), uTorchD: u(V3(0, 0, -1)), uTorchK: u(0),
  uAlt: u(0), uMistY: u(0), uAir: u(4e-5), uOrg: u(new THREE.Vector2()), uHour: u(12), tTop: u(null), uBend: u(1), tCld: u(null), uCld: u(V3(0, 0, 0)), uShK: u(.3), uShT: u(new THREE.Vector4()) /* one dot of each shadow map: in metres, then as a share of the map */, uBlk: u(0) /* 1: everything built of plain blocks. .3: only plain walls, roofs and sea */, uDive: u(0) /* 1: the eye is under the sea */, uHull: u(new THREE.Matrix4()) /* from the world to the first carriage */, uFoam: u([new THREE.Vector4(), new THREE.Vector4()]) /* where the train breaks the surface: x, z, how much */, uPlay: u(new THREE.Vector4()) /* playful looks: plain surfaces, flat light in two tones, gloss, brighter paint */,
};

export const NOISE = /*glsl*/`
uniform sampler2D uTab, uTabL; uniform float uTime, uFrame, uWet, uSnow, uRain;${AIR ? ' uniform vec2 uOrg;' : ''}
#define sat(x) clamp(x,0.,1.)
float vn(vec2 p){ vec2 fl=floor(p); ivec2 i=ivec2(fl); vec2 f=p-fl; f=f*f*f*(f*(f*6.-15.)+10.);
  float a=texelFetch(uTab,i&255,0).r,b=texelFetch(uTab,(i+ivec2(1,0))&255,0).r,c=texelFetch(uTab,(i+ivec2(0,1))&255,0).r,d=texelFetch(uTab,(i+ivec2(1,1))&255,0).r;
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec2 uv=(i.xy+vec2(37.,239.)*i.z)+f.xy; vec2 g=textureLod(uTabL,(uv+.5)/256.,0.).yx; return mix(g.x,g.y,f.z); }
// same noise from one filtered fetch: for colour and masks, not for anything geometry depends on
float vq(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(uTabL,(i+f+.5)/256.,0.).r; }
float fbm2(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vq(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.9375; }
float fbm3(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn3(p); p=p.yzx*2.03+3.1; a*=.5; } return s/.9375; }
float h11(float n){ return fract(sin(n*91.345)*47453.5453); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float ign(vec2 p){ p+=5.588238*mod(uFrame,64.); return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// value noise with exact derivatives (x = value, yzw = gradient)
vec4 nd(vec3 p){ vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),v=30.*f*f*(f*(f-2.)+1.); ivec2 c=ivec2(i.xy+vec2(37.,239.)*i.z);
  vec2 A=texelFetch(uTabL,c&255,0).yx,B=texelFetch(uTabL,(c+ivec2(1,0))&255,0).yx,C=texelFetch(uTabL,(c+ivec2(0,1))&255,0).yx,D=texelFetch(uTabL,(c+ivec2(1,1))&255,0).yx;
  float a=A.x,b=B.x,k=C.x,d=D.x,e=A.y,g=B.y,h=C.y,j=D.y,k1=b-a,k2=k-a,k3=e-a,k4=a-b-k+d,k5=a-k-e+h,k6=a-b-e+g,k7=-a+b+k-d+e-g-h+j;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,v*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
const mat3 OCT=mat3(0.,1.62,1.22,-1.62,.73,-.97,-1.22,-.97,1.30);
// Musgrave ridged multifractal and plain fBm. Octaves stop at the pixel footprint px, so there is never a texture to blur or tile.
vec4 ridged(vec3 p,float px,int o,float H){ float a=.5,w=1.,f=1.,s=0.,t=0.; vec3 g=vec3(0); mat3 J=mat3(1.); for(int i=0;i<o;i++){ float fd=1.-smoothstep(.3,.8,f*px); if(fd<=0.){ s+=a*w*.45; break; } vec4 n=nd(J*p+float(i)*7.3); float r=1.-abs(n.x*2.-1.),sg=n.x>.5?-2.:2.; s+=a*w*mix(.45,r*r,fd); g+=a*w*fd*2.*r*sg*(n.yzw*J); w=sat(r*r*1.9+.08); a*=H; J=OCT*J; f*=2.03; } return vec4(s,g); }
vec4 fbmd(vec3 p,float px,int o,float H){ float a=.5,f=1.,s=0.; vec3 g=vec3(0); mat3 J=mat3(1.); for(int i=0;i<o;i++){ float fd=1.-smoothstep(.3,.8,f*px); if(fd<=0.) { s+=a*.5; break; } vec4 n=nd(J*p+float(i)*5.1); s+=a*mix(.5,n.x,fd); g+=a*fd*(n.yzw*J); a*=H; J=OCT*J; f*=2.03; } return vec4(s,g); }
vec3 qrot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
`;

// nothing burns here
const BURN = `
#define AIR
uniform float uAlt; vec2 burnAt(vec2 p){ return vec2(0); } vec3 fireGlow(vec3 w,vec3 n){ return vec3(0); }
`;
// beyond the two shadow maps: walk towards the sun over a small height map of the bay, roofs and woods in red, bare ground in green
const FARSH = `
uniform sampler2D tTop; uniform vec2 uWH; float gHt=99.;
float farSh(vec3 w){ float l=max(length(uSunDir.xz),.05),e=uSunDir.y/l,j=ign(gl_FragCoord.xy),s=1.; vec2 d=uSunDir.xz/l; if(e>3.) return 1.;
  for(int i=0;i<${LITE ? 3 : 5};i++){ float t=9.+(float(i)+j)*${LITE ? '15.' : '10.'}; s=min(s,smoothstep(2.,-1.5,textureLod(tTop,(w.xz+d*t)/uWH+.5,0.).r-w.y-t*e)); }
  for(int i=0;i<${LITE ? 3 : 5};i++){ float t=70.*pow(1.75,float(i)+j); s=min(s,smoothstep(2.+t*.02,-t*.02,textureLod(tTop,(w.xz+d*t)/uWH+.5,0.).g-w.y-t*e)); } return s; }`;
export const LIGHT = BURN + /*glsl*/`
uniform vec3 uCamPos,uSunDir,uSunCol,uFlashPos,uFlashCol; uniform vec3 uSH[9];
uniform sampler2D uSkyA,uSkyB; uniform float uSkyMix; uniform float uCv,uTorchK,uNight,uHaze,uMist; uniform vec3 uTorchP,uTorchD; uniform highp sampler2DShadow uSh0,uSh1; uniform mat4 uShM0,uShM1; uniform vec2 uWind;
const float PI=3.14159265;
vec3 skyTex(vec3 d,float l){ vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/PI+.5); vec3 a=textureLod(uSkyA,uv,l).rgb; return uSkyMix>.001?mix(a,textureLod(uSkyB,uv,l).rgb,uSkyMix):a; }
vec3 irr(vec3 n){ return max(vec3(.0),uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y)); }
#ifdef PROBE
uniform vec3 uLP[9]; uniform float uPG;
vec3 irrL(vec3 n){ return max(vec3(.0),uLP[0]*.282095+uLP[1]*.488603*n.y+uLP[2]*.488603*n.z+uLP[3]*.488603*n.x+uLP[4]*1.092548*n.x*n.y+uLP[5]*1.092548*n.y*n.z+uLP[6]*.315392*(3.*n.z*n.z-1.)+uLP[7]*1.092548*n.x*n.z+uLP[8]*.546274*(n.x*n.x-n.y*n.y)); }
// what a surface mirrors: sky only where there is sky, otherwise the ground and walls around it
vec3 envL(vec3 R,float rough){ vec3 a=irrL(R),b=irr(R); float up=smoothstep(-.10-.5*rough,.12+.5*rough,R.y); return mix(a/PI,skyTex(normalize(vec3(R.x,max(R.y,.02),R.z)),rough*7.+1.)*min(1.,dot(a,vec3(.3,.6,.1))/(dot(b,vec3(.3,.6,.1))+1e-4)),up); }
#endif
${AIR ? `// cloud shadows are painted once into a small map that follows him, then only looked up
uniform sampler2D tCld; uniform vec3 uCld; uniform float uShK;
float cloudSh(vec2 p){ vec2 q=(p-uCld.xy)*uCld.z; vec2 e=abs(q-.5); float v=textureLod(tCld,q,0.).r; return mix(uShK,1.,mix(v,.75,smoothstep(.44,.5,max(e.x,e.y)))); }` : 'float cloudSh(vec2 p){ return mix(.3,1.,smoothstep(.74-uCv*.35,.60-uCv*.35,fbm2(p/210.+uWind*uTime*.006+vec2(3.1,8.4)))); }'}
vec3 torch(vec3 w){ if(uTorchK<=0.) return vec3(0); vec3 d=w-uTorchP; float l2=dot(d,d),c=dot(d,uTorchD)/sqrt(l2); return vec3(1.,.97,.90)*uTorchK*(smoothstep(.955,.992,c)+.16*smoothstep(.80,.95,c))/(l2+.6); }
float shTap(vec3 w){ vec3 a=(uShM0*vec4(w,1.)).xyz; if(all(lessThan(abs(a-.5),vec3(.49)))) return textureLod(uSh0,a,0.); a=(uShM1*vec4(w,1.)).xyz; if(all(lessThan(abs(a-.5),vec3(.49)))) return textureLod(uSh1,a,0.); return 1.; }
#ifdef FRAG
float gMicro=1.; uniform vec4 uPlay; uniform float uBlk;${AIR ? FARSH : ''}
float shadow(vec3 w,vec3 n){
  float r=ign(gl_FragCoord.xy)*6.2832; vec3 a=(uShM0*vec4(w+n*.034,1.)).xyz; float s=0.;
  if(all(lessThan(abs(a-.5),vec3(.48)))){ for(int i=0;i<${LITE || LEAN ? 4 : 8};i++){ float t=float(i)*2.39996+r,q=sqrt((float(i)+.5)/${LITE || LEAN ? 4 : 8}.); s+=textureLod(uSh0,a+vec3(cos(t),sin(t),0.)*q*.00085,0.); } return s/${LITE || LEAN ? 4 : 8}.; }
  a=(uShM1*vec4(w+n*.17,1.)).xyz; if(all(lessThan(abs(a-.5),vec3(.49)))){ for(int i=0;i<5;i++){ float t=float(i)*2.39996+r,q=sqrt((float(i)+.5)/5.); s+=textureLod(uSh1,a+vec3(cos(t),sin(t),0.)*q*.0007,0.); } return s/5.; }
  return ${AIR ? 'farSh(w)' : '1.'}; }
// in blocks: the edge of a shadow is a drawn line. The map is smoothed a little, so its steps vanish, and then cut clean at the half-way mark, one dot of the picture wide
uniform vec4 uShT;
float tent(highp sampler2DShadow m,vec3 a,float t){ float s=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=textureLod(m,a+vec3(float(x)*t,float(y)*t,0.),0.)*float((2-abs(x))*(2-abs(y))); return s/16.; }
float hardSh(vec3 w,vec3 n){ float s=1.; vec3 a=(uShM0*vec4(w+n*uShT.x*1.6,1.)).xyz; if(all(lessThan(abs(a-.5),vec3(.485)))) s=tent(uSh0,a,uShT.z); else { a=(uShM1*vec4(w+n*uShT.y*1.6,1.)).xyz; if(all(lessThan(abs(a-.5),vec3(.49)))) s=tent(uSh1,a,uShT.w); } float e=clamp(fwidth(s)*.75,.03,.5); return smoothstep(.5-e,.5+e,s); }
uniform float uDive;
// under the sea: what the water itself looks like in a direction, how the light falls off with depth, and the net of light that the waves throw on everything
vec3 wat(vec3 r){ float u=r.y*.5+.5; vec3 k=irr(vec3(0.,1.,0.))/PI*.75+uSunCol*.035; return dot(k,vec3(.3,.55,.15))*mix(vec3(.06,.62,.80),vec3(.95,4.6,4.1),pow(u,2.4)); }
float caus(vec3 w){ vec2 p=w.xz+uSunDir.xz/max(.3,uSunDir.y)*-w.y; p+=.5*vec2(vq(p*.7+uTime*.3),vq(p*.7+9.-uTime*.26)); float a=1.-abs(vq(p*.62+uTime*.24)*2.-1.),b=1.-abs(vq(p*.95-vec2(.21,.17)*uTime+7.)*2.-1.); return a*b; } 
vec3 wetL(vec3 w,vec3 n){ if(uDive<.5||w.y>0.) return vec3(1.); float c=caus(w); return 3.6*exp(w.y*vec3(.040,.014,.024))*vec3(1.02,1.02,.92)*(1.+smoothstep(-.1,.6,n.y)*(1.9*c*c*c*c*2.2-.30)*exp(w.y*.04)); }
struct Surf{ vec3 alb; float rough; float metal; float ao; float trans; vec3 N; float spec; };
float D_(float a,float nh){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float G_(float a,float nv,float nl){ float k=a*.5; return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k)); }
vec3 brdf(Surf s,vec3 V,vec3 L,vec3 f0){ vec3 H=normalize(V+L); float nl=sat(dot(s.N,L)),nv=abs(dot(s.N,V))+.02,nh=sat(dot(s.N,H)),vh=sat(dot(V,H)); float a=max(.03,s.rough*s.rough);
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.); return (s.alb*(1.-s.metal)*(1.-F)/PI+F*min(D_(a,nh),60.)*G_(a,nv,nl))*nl; }
vec3 shade(Surf s,vec3 w,vec3 gn){
  if(uBlk>.5){ float nl=dot(gn,uSunDir),lit=hardSh(w,gn)*step(.02,nl); vec3 sky=irr(vec3(0.,1.,0.))/PI; vec3 k=s.alb*(uSunCol/PI*lit*(.50+.36*sat(nl*1.6))+sky*(.86+.24*gn.y+.09*gn.x)); if(uTorchK>0.) k+=s.alb*torch(w)/PI; return k; }
  vec3 V=normalize(uCamPos-w); vec3 f0=mix(vec3(.04*s.spec),s.alb,s.metal);
  // specular AA from normal variance
  vec3 dx=dFdx(s.N),dy=dFdy(s.N); s.rough=sqrt(sqrt(min(1.,pow(s.rough,4.)+min(.18,.5*(dot(dx,dx)+dot(dy,dy))))));
  float sh=(dot(gn,uSunDir)>0.||s.trans>0.)?shadow(w,gn):0.; vec3 sun=uSunCol*cloudSh(w.xz)*sh*gMicro;
  vec3 c=brdf(s,V,uSunDir,f0)*sun*mix(1.,s.ao,.5);
  if(s.trans>0.){ float t=pow(sat(dot(V,-uSunDir)),3.)*1.4+.45*sat(-dot(s.N,uSunDir)*.6+.4); c+=s.alb*s.alb*3.2*s.trans*t*sun/PI; }
  vec3 L=uFlashPos-w; float d2=dot(L,L); if(uFlashCol.x>0.) c+=brdf(s,V,L/sqrt(d2),f0)*uFlashCol/(d2+.05);
  if(uTorchK>0.){ vec3 t=torch(w); if(t.x>1e-4) c+=brdf(s,V,normalize(uTorchP-w),f0)*t; }
  float nv=sat(dot(s.N,V)); vec3 R=reflect(-V,s.N); vec4 r=s.rough*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04); float a4=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a4+r.zw;
  float so=sat(pow(nv+s.ao,exp2(-16.*s.rough-1.))-1.+s.ao); so*=sat(1.+1.2*dot(R,gn));
  #ifdef PROBE
  float lo=PROBE==2?1.:mix(.45,1.,smoothstep(-.02,.55,w.y-uPG)); // close to the ground the grass itself hides the sky
  c+=irrL(s.N)*s.alb*(1.-s.metal)*s.ao*lo/PI*(1.+.25*s.trans);
  c+=envL(R,s.rough)*(f0*ab.x+ab.y)*so*lo;
  #else
  c+=irr(s.N)*s.alb*(1.-s.metal)*s.ao/PI*(1.+.25*s.trans);
  c+=skyTex(R,s.rough*7.+1.)*(f0*ab.x+ab.y)*so;
  #endif
  if(uPlay.y>0.){ float nl=dot(mix(s.N,gn,.7),uSunDir),lit=smoothstep(.10,.16,nl)*smoothstep(.30,.62,sh); vec3 key=uSunCol*mix(1.,cloudSh(w.xz),.45)/PI,sky=irr(vec3(0.,1.,0.))/PI,k=s.alb*(key*lit*.82+sky*(.92+.22*gn.y)+key*.05); float fz=pow(1.-nv,4.)*(1.-s.rough)+s.metal*.35; k+=skyTex(R,3.)*min(.75,fz)*.8; if(uTorchK>0.) k+=s.alb*torch(w)/PI; c=mix(c,k,uPlay.y); }
${AIR ? '  c+=fireGlow(w,s.N)*(s.alb*(1.-s.metal)+.02);\n' : ''}  return c; }
#endif
`;

// One recipe for everything. head/vert: how it is placed. surf: what it is made of, writing into s and emi. cut: where its shadow has holes. vm: how much of the picture's movement it follows (1 the land, .65 the train)
export function make({ head = '', vert = '', decl = '', surf = '', cut = '', uniforms = {}, side = THREE.FrontSide, vm = '1.', defines = {}, flat, fdecl, plane, reach, own, raw }) {
  const mk = shadow => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: shadow ? THREE.DoubleSide : side, uniforms: { ...U, ...uniforms }, defines: { FRAG: 1, ...(LITE ? { LITE: 1 } : {}), ...defines, ...(shadow ? { SHADOW: 1 } : {}) },
    vertexShader: NOISE + `uniform vec3 uCamPos,uCamF; uniform vec2 uWind; uniform vec4 uGrow; uniform float uLaid,uNight; out vec3 vW,vN; ${head}
      void main(){ vec3 p=position,n=normal; ${vert} vW=(modelMatrix*vec4(p,1.)).xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: shadow ? (cut ? NOISE + `layout(location=0) out highp vec4 oC; in vec3 vW,vN; ${decl} void main(){ ${cut} oC=vec4(1.); }` : 'layout(location=0) out highp vec4 oC; void main(){ oC=vec4(1.); }')
      : NOISE + LIGHT + `layout(location=0) out highp vec4 oC; in vec3 vW,vN; float vqP(vec2 p){ return mix(vq(p),.5,uPlay.x); } float fbm2P(vec2 p){ return uPlay.x>.98?.5:mix(fbm2(p),.5,uPlay.x); } float fbm3P(vec3 p){ return uPlay.x>.98?.5:mix(fbm3(p),.5,uPlay.x); }
#define vq vqP
#define fbm2 fbm2P
#define fbm3 fbm3P
 ${decl}
      void main(){ vec3 gn=normalize(vN),emi=vec3(0),V=normalize(uCamPos-vW); ${side === THREE.DoubleSide ? 'if(dot(gn,V)<0.) gn=-gn; ' : ''}float px=sqrt(length(dFdx(vW))*length(dFdy(vW))),dist=length(vW-uCamPos); Surf s; s.alb=vec3(.5); s.rough=.85; s.metal=0.; s.ao=1.; s.trans=0.; s.spec=1.; s.N=gn; ${surf}
      if(uBlk>.5){ s.N=gn; s.ao=1.; }
      if(uPlay.w>0.){ float l=dot(s.alb,vec3(.27,.60,.13)); vec3 a=max(vec3(0.),mix(vec3(l),s.alb,1.+.55*uPlay.w)); s.alb=min(vec3(.9),a*mix(1.,pow(max(l,.004),-.26)*.86,uPlay.w)); } if(uPlay.z>0.){ s.rough=mix(s.rough,min(s.rough,.42),uPlay.z*(1.-smoothstep(.93,.99,gn.y))); s.N=normalize(mix(s.N,gn,uPlay.z*.7)); }
      { float wt=sat(uWet*1.7-.75); s.alb*=mix(1.,.62,wt*(1.-s.metal)); s.rough=mix(s.rough,s.rough*.42,wt*sat(.45+gn.y*.6)); } oC=vec4(min(shade(s,vW,gn)*wetL(vW,gn)${own ? '*(uDive>.5?.42:1.)' : ''}+emi,vec3(400.)),${vm}); }` });
  const m = mk(false); m.userData = { depth: mk(true), flat: flat && make.flat ? () => { const f = make.flat({ head, vert, decl, uniforms, side, flat, fdecl, plane, reach, own, raw }, flat.includes('/*ground*/')); f.userData.reach = reach; return f; } : null }; return m; // flat: the same thing for the flat look, made when it is first needed
}
export const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = true;
export const shadowed = []; // {mesh, level} level: 1 near only, 2 near+far
export function add(mesh, shadowLevel = 2) {
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.main = mesh.material; if (shadowLevel) mesh.userData.depth = mesh.material.userData.depth; mesh.userData.sl = shadowLevel; scene.add(mesh); return mesh;
}
export function fsq() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; }
const quadCam = new THREE.Camera(), quadScene = new THREE.Scene(), quad = new THREE.Mesh(fsq()); quad.frustumCulled = false; quadScene.add(quad);
export function pass(renderer, material, target) { quad.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }
export function passMat(frag, uniforms = {}, defines = {}, opts = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: { FRAG: 1, ...defines }, uniforms: { ...U, ...uniforms }, depthTest: false, depthWrite: false, vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'in vec2 vUv; layout(location=0) out highp vec4 oC;\n' + frag, ...opts });
}
export function RT(w, h, o = {}) { return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); }

// a ball round a shape, from its box: quicker than measuring every corner twice
export function ball(g) { const p = g.attributes.position.array, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } g.boundingSphere = p.length ? new THREE.Sphere(V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2) : new THREE.Sphere(V3(), -1); return g; }
