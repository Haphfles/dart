// Clock, sun and moon, weather state.
import * as THREE from 'three';
import { U, V3, sstep } from './core.js';
export const WEATHER = {
  clear: { label: 'Clear', cv: -.13, sun: 1, haze: .8, mist: .6, wet: .42, rain: 0, snow: 0, cover: 0, wind: 1 },
  cloud: { label: 'Broken cloud', cv: .0, sun: 1, haze: 1.1, mist: .8, wet: .48, rain: 0, snow: 0, cover: 0, wind: 1.1 },
  fog: { label: 'Fog', cv: .12, sun: .34, haze: 9, mist: 3.5, wet: .6, rain: 0, snow: 0, cover: 0, wind: .35 },
  rain: { label: 'Rain', cv: .34, sun: .07, haze: 2.6, mist: 1.6, wet: 1, rain: 1, snow: 0, cover: 0, wind: 1.9 },
  snow: { label: 'Snow', cv: .30, sun: .035, haze: 3.0, mist: 1.2, wet: .55, rain: 0, snow: 1, cover: 1, wind: .9 },
};
const LAT = 53.3 * Math.PI / 180, DEC = 6 * Math.PI / 180, body = (h, d) => { const H = (h - 12) / 12 * Math.PI, e = -Math.cos(d) * Math.sin(H), n = Math.cos(LAT) * Math.sin(d) - Math.sin(LAT) * Math.cos(d) * Math.cos(H), u = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H); return [e, n, u]; };
// true bearings: it rises over the sea and sets behind the mountains
const dir = (h, d) => { const [e, n, u] = body(h, d); return V3(e, u, -n); };
const E0 = V3(30, 30.5, 31.5), trans = y => { const el = Math.asin(y) * 57.3, m = 1 / (Math.max(0, y) + .15 * Math.pow(Math.max(.1, el + 3.885), -1.253)); return V3(.0464 + .07, .108 + .075 + .02, .265 + .08).multiplyScalar(-m * .92).toArray().map(Math.exp); };
export class Env {
  constructor(hour = 9.4, kind = 'cloud') { this.hour = this.goal = hour; this.rate = 1 / 100; this.set(kind, true); this.off = V3(); this.auto = false; this.shift = 150; this.day = 0; }
  set(kind, now) { this.kind = kind; this.want = WEATHER[kind]; if (now) this.s = { ...this.want }; }
  at(h) { h = ((h % 24) + 24) % 24; const sun = dir(h, DEC), moon = dir(h + 11.2, .16), nk = sstep(-.03, -.12, sun.y); return { sun, moon, sunE: E0.clone(), moonE: V3(.62, .80, 1.12).multiplyScalar(.30 * nk * sstep(-.02, .1, moon.y)) }; }
  jumpTo(h) { let d = (h - this.goal) % 24; if (d > 12) d -= 24; if (d < -12) d += 24; this.goal += d; }
  update(dt, cam, vel) {
    this.goal += dt * this.rate; this.hour += (this.goal - this.hour) * (1 - Math.exp(-dt * 2.6)); const w = this.want, s = this.s, k = (a, t) => s[a] += (w[a] - s[a]) * (1 - Math.exp(-dt / t)); k('cv', 1.4); k('sun', 1.2); k('haze', 2.5); k('mist', 3); k('rain', 2); k('snow', 2); k('wind', 3); k('wet', w.wet > s.wet ? 5 : 16); k('cover', w.cover > s.cover ? 7 : 9);
    if (this.auto && (this.shift -= dt) < 0) { this.shift = 130 + Math.random() * 160; const o = Object.keys(WEATHER).filter(x => x !== this.kind && (x !== 'snow' || Math.random() < .5)); this.set(o[Math.floor(Math.random() * o.length)]); this.changed = true; }
    const q = this.at(this.hour), h = ((this.hour % 24) + 24) % 24, day = sstep(-.02, .06, q.sun.y), dawn = Math.exp(-(((h - 6.9) / 1.7) ** 2)) + .6 * Math.exp(-(((h - 18.2) / 1.5) ** 2)), L = q.sun.y > -.03 ? 0 : 1; this.night = 1 - sstep(-.12, .05, q.sun.y); this.h = h;
    const D = L ? q.moon : q.sun, C = L ? V3(.80, .92, 1.12).multiplyScalar(q.moonE.z / 1.12 * 2.7) : V3(...trans(q.sun.y)).multiply(E0).multiplyScalar(day); D.y = Math.max(D.y, .03); U.uSunDir.value.copy(D.normalize()); U.uSunCol.value.copy(C).multiplyScalar(s.sun); U.uSunR.value.copy(this.at(this.hour).sun); U.uMoonR.value.copy(q.moon); U.uNight.value = this.night; U.uCv.value = s.cv;
    U.uWet.value = s.wet; U.uSnow.value = s.cover; U.uRain.value = s.rain; U.uFall.value.set(s.rain, s.snow); U.uHaze.value = s.haze * (1 + .5 * dawn); U.uMist.value = s.mist * (.7 + 2.2 * dawn + .5 * this.night); U.uWind.value.set(1.6, .7).multiplyScalar(s.wind);
  }
}
