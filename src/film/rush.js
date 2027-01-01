// Motion blur for real speed. Every picture comes with, in its fourth channel, how near each thing is: 0 the train itself, then from nearly nothing for the sky up to 1 for what is right beside you.
// Near things therefore streak, far hills hardly move, and the cabin stays sharp, only trembling a little with the light that sweeps past.
import * as THREE from 'three';
import { LITE, passMat, pass } from './core.js';
const NEAR = 6, g = v => ({ value: v });
export const HOLD = '.0', FAR = 'clamp(6./max(dist,.01),.012,1.)'; // what the plain paints write
const KIT = `uniform sampler2D t; uniform vec3 uA; uniform vec4 uK; /* strength, step of the first pass, inside, sweep */ const float N=float(NN);
  vec2 fl(vec2 uv){ return (uA.xy-(uv*2.-1.)*uA.z)*.5*uK.x; } `;
export class Rush {
  constructor(r) { this.r = r; this.k = 0; this.u = { t: g(null), uA: g(new THREE.Vector3()), uK: g(new THREE.Vector4()) }; const D = { NN: LITE ? 12 : 24 };
    this.a = passMat(KIT + `void main(){ vec4 c=textureLod(t,vUv,0.); if(c.a<.006){ oC=c; return; } vec2 f=fl(vUv); float l=length(f),m=min(.17,l*.55),st=2.*m/N; if(m<.0006){ oC=c; return; } f/=l; float r0=max(min(m,l*c.a*.5),st*.5),w=1./r0; vec3 s=c.rgb*w;
      for(float i=0.;i<N;i++){ float d=(i+.5)*st-m; vec2 q=vUv+f*d; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; vec4 k=textureLod(t,q,0.); if(k.a<.006) continue; float r=max(min(m,length(fl(q))*k.a*.5),st*.5),x=clamp((r-abs(d))/st+.5,0.,1.)/r; s+=k.rgb*x; w+=x; } oC=vec4(s/w,c.a); }`, this.u, D);
    this.b = passMat(KIT + `void main(){ vec4 c=textureLod(t,vUv,0.); vec2 f=fl(vUv); float l=length(f); vec3 s=c.rgb; float w=1.;
      if(c.a<.006){ if(uK.z>0.){ vec2 n=vUv*2.-1.; float e=dot(n,n); vec2 v=n*e*.0035*uK.z; for(float i=-2.;i<3.;i++){ vec4 k=textureLod(t,vUv+v*i*.5,0.); if(k.a<.006){ s+=k.rgb; w++; } } s/=w; float x=(length(n)*.7-(uK.w*1.7-.35))/.2; s*=1.+.16*uK.z*exp(-x*x); } oC=vec4(s,1.); return; }
      if(l>.001){ float m=min(.17,l*.55),h=min(2.*m/N,l*c.a*.5); vec2 v=f/l*h; for(float i=-2.;i<3.;i++){ vec4 k=textureLod(t,vUv+v*i*.25,0.); if(k.a>=.006){ s+=k.rgb; w++; } } s/=w; } oC=vec4(s,1.); }`, this.u, D); this.sw = 0; { const o = this.rt('mid', 4, 4), i = this.rt('in', 4, 4); this.u.t.value = i.texture; pass(r, this.a, o); this.u.t.value = o.texture; pass(r, this.b, i); } /* drawn once, tiny, while loading: no hiccup later */ }
  // v: metres a second. dir: which way we are going, in the world
  set(dt, v, dir, cam, inside, on) { const x = Math.max(0, Math.min(1, (Math.abs(v) - 42) / 58)), k = on ? x * x * (3 - 2 * x) : 0; this.k = k; if (k < .004) return; const P = cam.projectionMatrix.elements, T = new THREE.Vector3().copy(dir).transformDirection(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); this.u.uA.value.set(-P[0] * T.x, -P[5] * T.y, T.z); this.sw = (this.sw + dt * Math.abs(v) / 75) % 1; this.u.uK.value.set(k * Math.abs(v) / 17 / NEAR, 0, inside ? k : 0, this.sw); }
  rt(n, w, h) { const o = (this.ts ||= {})[n]; if (o && o.width === w && o.height === h) return o; o?.dispose(); return this.ts[n] = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); }
  input() { const c = this.r.domElement; return this.rt('in', c.width, c.height); }
  draw(tex) { const c = this.r.domElement, o = this.rt('mid', c.width, c.height); this.u.t.value = tex; pass(this.r, this.a, o); this.u.t.value = o.texture; pass(this.r, this.b, null); }
}
