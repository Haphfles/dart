// Copied from Games/Ireland/kit.js. Change it there, then run: node Ireland/update.mjs
// Building blocks for the landmarks. Everything is in real metres: x east, y up, z south. No engine needed: it only makes lists of numbers.
export const M = { paint: 0, stone: 1, metal: 2, glass: 3, lamp: 4, brick: 5, roof: 6, shell: 7, windows: 8, grass: 9, seats: 10, rock: 11 };
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, seen = {}, rgb = h => seen[h] ||= [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const TAU = Math.PI * 2;
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.lamps = []; this.at(0, 0, 0); }
  // where the next pieces go: a place and a turn, like a small drawing board
  at(x = 0, y = 0, z = 0, a = 0) { this.o = [x, y, z, Math.cos(a), Math.sin(a)]; return this; }
  // g: how far round a curved wall this corner is, so that its stones turn with it
  v(p, n, c, m, g) { const [x, y, z, k, s] = this.o; this.p.push(x + p[0] * k + p[2] * s, y + p[1], z - p[0] * s + p[2] * k); this.n.push(n[0] * k + n[2] * s, n[1], -n[0] * s + n[2] * k); this.c.push(c[0], c[1], c[2], m); this.a.push(g === undefined ? 0 : 1e4 + g); }
  tri(a, b, d, col, m = 0, n) { const c = rgb(col); n ||= unit(cross(sub(b, a), sub(d, a))); for (const q of [a, b, d]) this.v(q, n, c, m); return this; }
  quad(a, b, c, d, col, m = 0) { const n = unit(cross(sub(c, a), sub(d, b))); return this.tri(a, b, c, col, m, n).tri(a, c, d, col, m, n); }
  // any smooth surface: f(u, v) gives a point, u and v from 0 to 1
  skin(f, nu, nv, col, m = 0) { const G = [], N = [], c = rgb(col), e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; G.push(f(u, v)); const a = sub(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v)), b = sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))); let n = cross(a, b); if (Math.hypot(...n) < 1e-12) n = [0, 1, 0]; N.push(unit(n)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; for (const q of [k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2]) this.v(G[q], N[q], c, m); } return this; }
  // turned on a lathe: [radius, height] pairs from the bottom up
  turn(L, col, m = 0, n = 20, x = 0, z = 0) { const c = rgb(col); for (let j = 0; j < L.length - 1; j++) { const [r0, y0] = L[j], [r1, y1] = L[j + 1], l = Math.hypot(y1 - y0, r1 - r0) || 1, nr = (y1 - y0) / l, ny = (r0 - r1) / l; for (let i = 0; i < n; i++) { const P = [i, i + 1].map(k => [Math.cos(k / n * TAU), Math.sin(k / n * TAU)]), q = (k, r, y) => [[x + P[k][0] * r, y, z + P[k][1] * r], [P[k][0] * nr, ny, P[k][1] * nr], (i + k) / n * TAU * Math.max(r0, r1)]; for (const [k, r, y] of [[0, r0, y0], [0, r1, y1], [1, r1, y1], [0, r0, y0], [1, r1, y1], [1, r0, y0]]) { const [a, b, g] = q(k, r, y); this.v(a, b, c, m, g); } } } return this; }
  // box standing at height y, middle at x, z: length, height, width, turned by a
  box(x, y, z, l, h, w, col, m = 0, a = 0, col2 = col, m2 = m) { const k = Math.cos(a), s = Math.sin(a), P = (u, v, t) => [x + u * k + v * s, t, z - u * s + v * k], L = l / 2, W = w / 2, y1 = y + h, r = [[-L, W], [L, W], [L, -W], [-L, -W]]; for (let i = 0; i < 4; i++) { const p = r[i], q = r[(i + 1) % 4]; this.quad(P(...p, y), P(...q, y), P(...q, y1), P(...p, y1), col, m); } this.quad(...r.map(q => P(...q, y1)), col2, m2); return this.quad(...[...r].reverse().map(q => P(...q, y)), col, m); }
  // walls round any outline, with a flat top
  block(L, y, y1, col, m = 0, col2 = col, m2 = 0) { const c = L.reduce((s, q) => [s[0] + q[0] / L.length, s[1] + q[1] / L.length], [0, 0]); L.forEach((p, i) => { const q = L[(i + 1) % L.length]; this.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, m); this.tri([p[0], y1, p[1]], [q[0], y1, q[1]], [c[0], y1, c[1]], col2, m2, [0, 1, 0]); }); return this; }
  // round bar between two places
  bar(a, b, r, col, m = 2, n = 6, r1 = r) { const d = unit(sub(b, a)), x = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), y = cross(d, x), c = rgb(col), q = (i, o, k) => { const t = i / n * TAU, N = [0, 1, 2].map(j => x[j] * Math.cos(t) + y[j] * Math.sin(t)); this.v([o[0] + N[0] * k, o[1] + N[1] * k, o[2] + N[2] * k], N, c, m); }; for (let i = 0; i < n; i++) { q(i, a, r); q(i + 1, a, r); q(i + 1, b, r1); q(i, a, r); q(i + 1, b, r1); q(i, b, r1); } return this; }
  line(L, r, col, m = 2, n = 5) { for (let i = 0; i < L.length - 1; i++) this.bar(L[i], L[i + 1], r, col, m, n); return this; }
  ball(x, y, z, r, col, m = 0, n = 10) { return this.skin((u, v) => [x + r * Math.cos(u * TAU) * Math.sin(v * Math.PI), y - r * Math.cos(v * Math.PI), z + r * Math.sin(u * TAU) * Math.sin(v * Math.PI)], n, n * .6 | 0, col, m); }
  // pitched roof over a box, ridge along its length
  gable(x, y, z, l, w, rise, col, wall, a = 0, m = 6, over = .35, mw = 0) { const k = Math.cos(a), s = Math.sin(a), P = (u, t, v) => [x + u * k + v * s, t, z - u * s + v * k], L = l / 2 + over, W = w / 2 + over, d = y - rise * over / (w / 2); this.quad(P(-L, d, W), P(L, d, W), P(L, y + rise, 0), P(-L, y + rise, 0), col, m); this.quad(P(L, d, -W), P(-L, d, -W), P(-L, y + rise, 0), P(L, y + rise, 0), col, m); for (const e of [-1, 1]) this.tri(P(e * l / 2, y, w / 2), P(e * l / 2, y, -w / 2), P(e * l / 2, y + rise - .05, 0), wall, mw); return this; }
  // four sloping sides to a point
  spire(x, y, z, w, h, col, m = 6, a = 0) { const r = [0, 1, 2, 3].map(i => { const t = a + Math.PI / 4 + i * Math.PI / 2; return [x + Math.cos(t) * w * .7071, y, z + Math.sin(t) * w * .7071]; }); r.forEach((p, i) => this.tri(p, r[(i + 1) % 4], [x, y + h, z], col, m)); return this; }
  // posts and rails along a line of places
  fence(L, h, col = '#e8e8e4', every = 1.8, r = .035) { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / every)); for (const k of [1, .55]) this.bar([a[0], a[1] + h * k, a[2]], [b[0], b[1] + h * k, b[2]], r, col, 2, 4); for (let j = 0; j < n; j++) { const t = j / n, p = [0, 1, 2].map(q => a[q] + (b[q] - a[q]) * t); this.bar(p, [p[0], p[1] + h, p[2]], r, col, 2, 4); } } return this; }
  ring(x, y, z, r, n = 14) { return Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(i / n * TAU), y, z + r * Math.sin(i / n * TAU)]); }
  light(x, y, z, r, col = '#ffe9b8') { this.ball(x, y, z, r, col, M.lamp, 8); const [a, b, c, k, s] = this.o; this.lamps.push([a + x * k + z * s, b + y, c - x * s + z * k]); return this; }
  done() { return { position: new Float32Array(this.p), normal: new Float32Array(this.n), colour: new Float32Array(this.c), around: new Float32Array(this.a), lamps: this.lamps }; }
}
