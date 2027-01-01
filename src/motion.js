// The phone as a window: move it and the view goes along. Nothing is steered by it, it is only where you look. Reading the phone is the same as in Dive (src/tilt.js there).
import * as THREE from 'three';
const RAD = Math.PI / 180, E = globalThis.DeviceOrientationEvent, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), a = new THREE.Vector3(), b = new THREE.Vector3(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), FLAT = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);
// SIDE, TIP: how far the view goes for a turn of the phone; 1 is a real window, more saves your arms. WIDE, TALL: how far you can look
const SIDE = 1.5, TIP = 1.2, WIDE = 1.9, TALL = 1, wrap = v => Math.atan2(Math.sin(v), Math.cos(v));
const soft = (v, max) => { const s = Math.abs(v), k = max * .7; return s < k ? v : Math.sign(v) * (k + (max - k) * Math.tanh((s - k) / (max - k))); }; // slows down before the end
// which way the phone faces on the compass. Near straight up or down the top of the screen tells it
const facing = Q => { a.set(0, 0, -1).applyQuaternion(Q); if (Math.abs(a.y) > .75) { b.set(0, 1, 0).applyQuaternion(Q).multiplyScalar(-Math.sign(a.y)); a.lerp(b, Math.min(1, (Math.abs(a.y) - .75) / .2)); } return Math.atan2(-a.x, -a.z); };
export class Motion {
  constructor(tell = () => {}) { this.tell = tell; this.state = 'Off'; this.x = this.y = 0; this.to = [0, 0]; this.mid = null; this.seen = 0; this.run = 0; this.feel = this.feel.bind(this); }
  get asks() { return typeof E?.requestPermission === 'function'; } // an iPhone asks the player, and only after a tap
  set(s, msg) { this.state = s; this.tell(s, msg); }
  async start() {
    const run = ++this.run, gone = () => run !== this.run, fail = m => { if (!gone()) { this.stop(); this.tell('Off', m); } }; if (!E || !isSecureContext) return fail(isSecureContext ? 'This device has no motion sensor.' : 'Moving the phone only works on a page that starts with https.');
    try { if (this.asks && await E.requestPermission() !== 'granted') return fail('Motion was not allowed. Close the page, open it again and choose Allow.'); } catch { return fail('Motion was not allowed. Close the page, open it again and choose Allow.'); } if (gone()) return;
    this.set('Starting', ''); this.seen = 0; this.mid = null; addEventListener('deviceorientation', this.feel); for (let i = 0; i < 20 && !this.seen; i++) await new Promise(r => setTimeout(r, 100)); if (gone()) return; if (!this.seen) return fail('This device has no motion sensor.');
    this.set('On', 'Move your phone to look around.'); }
  stop() { this.run++; removeEventListener('deviceorientation', this.feel); this.state = 'Off'; }
  // where the phone points when it starts is straight ahead, however it is held
  feel(e) {
    if (e.alpha == null || e.beta == null || e.gamma == null) return; const turned = screen.orientation?.angle ?? globalThis.orientation ?? 0; q.setFromEuler(e1.set(e.beta * RAD, e.alpha * RAD, -e.gamma * RAD)).multiply(FLAT).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -turned * RAD));
    const way = facing(q), up = Math.asin(THREE.MathUtils.clamp(a.set(0, 0, -1).applyQuaternion(q).y, -1, 1)); this.seen = performance.now(); if (!this.mid || turned !== this.angle) { this.mid = [way, up]; this.angle = turned; } // held the other way round: start again from here
    const put = (i, v, gain, max) => { const end = max * 1.25 / gain; if (Math.abs(v) > end) { this.mid[i] += v - Math.sign(v) * end; v = Math.sign(v) * end; } else if (Math.abs(v) < .06) this.mid[i] += v * .0008; /* past the end the middle comes along, so turning back is felt at once; near the middle it settles, slowly */ this.to[i] = soft(v * gain, max); }; put(0, wrap(way - this.mid[0]), SIDE, WIDE); put(1, up - this.mid[1], TIP, TALL); }
  step(dt) { const live = this.state === 'On' && performance.now() - this.seen < 1500; for (const [k, i] of [['x', 0], ['y', 1]]) { const d = (live ? this.to[i] : 0) - this[k]; this[k] += d * (1 - Math.exp(-dt * (live ? 14 + Math.abs(d) * 60 : 2.5))); } } // a hand trembles: small moves are smoothed a little, big ones hardly
}
