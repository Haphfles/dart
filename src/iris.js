// From one style to the other: the new one opens in a circle, from your finger outwards. No fade: the last picture of the old style lies on top, and a growing hole is cut in it.
const LONG = .75;
export const iris = { on: false,
  // shot: draws one more frame, so there is a picture to keep. change: what happens under it
  open(c, shot, change, x = innerWidth / 2, y = innerHeight / 2) {
    if (this.on) return false; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); return true; }
    const k = Math.min(1, 1.5 * innerWidth / c.width), o = this.c ||= Object.assign(document.createElement('canvas'), { id: 'iris' }), g = o.getContext('2d'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); shot(); g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0, o.width, o.height); g.globalCompositeOperation = 'destination-out'; c.after(o); this.on = true;
    const s = o.width / innerWidth, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4, done = () => { o.remove(); o.width = 1; this.on = false; }; let t = 0, last = 0, wait = 3; /* the first pictures of the new style can take a moment: they are made out of sight */
    try { change(); } catch (e) { done(); throw e; }
    const step = now => { if (wait-- > 0) { last = now; return requestAnimationFrame(step); } t += Math.min(.04, (now - last) / 1000) / LONG; last = now; if (t >= 1) return done(); g.beginPath(); g.arc(x * s, y * s, far * s * (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)), 0, 7); g.fill(); requestAnimationFrame(step); }; requestAnimationFrame(step); return true; } };
