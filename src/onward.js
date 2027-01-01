// Past the last stop. The real line runs on from Greystones to Wicklow, so the track does too, along the shore until it is out of sight. Nobody can drive there.
// Howth is the true end of the line in real life: there the rails stop at a pair of buffers.
import { Track } from './track.js'; import { BAY, clamp, floor, shore } from './bay.js';
const SHAPE = [2.6, 3.2, 6, 15, 27, 31, 19, 7, 3.4, 9, 22, 40, 52, 44, 24, 8, 3.2, 3, 3, 10, 24, 30, 18, 6]; // heights, one each 62 m: low by the platforms, then over the hills
// gives back a second track that begins exactly where this one ends, or nothing when the end was moved away from Greystones
export function onward(t) {
  const e = t.n - 1, q = e * 3, [gx, gz] = BAY.rail.at(-1), x0 = t.P[q], z0 = t.P[q + 2]; if (Math.hypot(x0 - gx, z0 - gz) > 90) return null;
  const l = Math.hypot(t.T[q], t.T[q + 2]) || 1; let dx = t.T[q] / l, dz = t.T[q + 2] / l, x = x0, z = z0; const N = [{ x, z, h: t.P[q + 1] - floor(x, z), roll: 0, el: 0, st: -1 }], E = 24, far = BAY.H / 2 - 120; if (dz < .2) return null;
  N.push({ x: x + dx * 24, z: z + dz * 24, h: 0, roll: 0, el: 0, st: -1 }); N[1].h = Math.max(2.4, t.P[q + 1] + t.T[q + 1] * 24 - floor(N[1].x, N[1].z)); x = N[1].x; z = N[1].z;
  for (let d = 0, k = 0; k < SHAPE.length && z < far; d += 6) { // walk south, always about 46 m in from the water
    let a = 0, b = 0, w = 0; for (let i = 1; i <= 5; i++) { const X = x + dx * i * 22, Z = z + dz * i * 22; a += shore(X + E, Z) - shore(X - E, Z); b += shore(X, Z + E) - shore(X, Z - E); w += Math.min(160, shore(X, Z)) / 5; }
    const m = Math.hypot(a, b) || 1; a /= m; b /= m; let sx = -b, sz = a; if (sx * dx + sz * dz < 0) { sx = -sx; sz = -sz; } const pull = clamp((46 - w) / 60, -.8, .8); sx += a * pull; sz += b * pull; const s = Math.hypot(sx, sz) || 1, turn = clamp((dx * sz - dz * sx) / s, -.5, .5) * .09, c = Math.cos(turn), n = Math.sin(turn); [dx, dz] = [dx * c - dz * n, dx * n + dz * c]; x += dx * 6; z += dz * 6;
    if (d && d % 60 === 0) N.push({ x, z, h: SHAPE[k++], roll: 0, el: 0, st: -1 }); }
  if (N.length < 5) return null; const o = new Track(); o.nodes = N; o.build(); o.from = t.len; return o; }
// both as one, for clearing houses and trees out of the way
export const joined = (a, b) => { if (!b) return a; const f = k => { const A = new Float32Array(a[k].length + b[k].length); A.set(a[k]); A.set(b[k], a[k].length); return A; }; return { n: a.n + b.n, P: f('P'), U: f('U'), T: f('T') }; };
