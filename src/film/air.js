// Things you can see through are laid over the finished land, and hide themselves behind whatever stands nearer.
import * as THREE from 'three';
export const PRE = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, glslVersion: THREE.GLSL3 };
export const OCC = 'uniform sampler2D tDepth; uniform mat4 uP; uniform vec2 uPx; layout(location=0) out highp vec4 oC; float occ(float z,float s){ float d=textureLod(tDepth,gl_FragCoord.xy*uPx,0.).r; return clamp((uP[3][2]/(d*2.-1.+uP[2][2])-z)/s,0.,1.); } ';
