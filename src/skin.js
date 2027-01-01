// What the buttons and boards are made of. They are the little key caps of the driver's desk: cut from flat colour in Blocks, painted in Painting. The colours are those of the hour outside, so Space changes them too.
// cap: a button, lee: its shaded side, on: the one you are in, edge: its shaded side, ink: what is drawn on a button, board: the panels, under: their shaded side, soft: quiet words on a board
const B = [ // sunset, last DART, first DART, afternoon: the order of TIMES
  { cap: '#ffe6c4', lee: '#d9907f', on: '#ffb64a', edge: '#c9683f', ink: '#35284a', hot: '#c2452f', board: '#433a63', under: '#2c2647', soft: '#cdbcc9' },
  { cap: '#b9c3ec', lee: '#5f6cae', on: '#ffc45e', edge: '#b9783c', ink: '#141c40', hot: '#a8362c', board: '#22305f', under: '#141d42', soft: '#a9b5dc' },
  { cap: '#fff2e0', lee: '#dba49f', on: '#ffc05a', edge: '#d17c4c', ink: '#34345c', hot: '#bf4a38', board: '#5a5a8a', under: '#3e3f69', soft: '#dcd8e6' },
  { cap: '#ffffff', lee: '#8fb4cf', on: '#ffc44d', edge: '#d98638', ink: '#173c52', hot: '#cc4a2c', board: '#1f6482', under: '#134760', soft: '#bddbe4' } ];
const P = [
  { cap: '#dccbad', on: '#e7a23d', ink: '#20222f', hot: '#9a2f24', board: '#2b2b3f', soft: '#bdb2b0' },
  { cap: '#d3c8b4', on: '#dfa04a', ink: '#131a2b', hot: '#8a2a26', board: '#18223a', soft: '#a3abbd' },
  { cap: '#dcc9bd', on: '#e5a250', ink: '#26263c', hot: '#96322a', board: '#39395a', soft: '#c6bdc6' },
  { cap: '#e6dab9', on: '#e8a93c', ink: '#1d2b2b', hot: '#9c3520', board: '#26403f', soft: '#b9c3b2' } ];
// a dab of paint: the brushwork is real, lifted from the game's own painted cab (assets/paint.webp), and the edge is not quite straight. Kept soft, so that it stays easy to read
let hair; const made = {}, cloth = (w, h, r, col, soft, seed) => { const c = document.createElement('canvas'), d = 2; c.width = w * d; c.height = h * d; const g = c.getContext('2d'), m = 2, wob = k => Math.sin(k * .07 + seed) * .7 + Math.sin(k * .031 + seed * 2.3) * .7 + Math.sin(k * .19 + seed * 1.7) * .22, P = [], L = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) / 2 | 0); for (let i = 0; i < n; i++) { const o = wob(P.length * 2); P.push([x0 + (x1 - x0) * i / n + nx * o, y0 + (y1 - y0) * i / n + ny * o]); } }, A = (x, y, a) => { for (let i = 0; i < 6; i++) { const q = a + i / 6 * Math.PI / 2, o = r + wob(P.length * 2); P.push([x + Math.cos(q) * o, y + Math.sin(q) * o]); } };
  g.scale(d, d); L(m + r, m, w - m - r, m, 0, -1); A(w - m - r, m + r, -Math.PI / 2); L(w - m, m + r, w - m, h - m - r, 1, 0); A(w - m - r, h - m - r, 0); L(w - m - r, h - m, m + r, h - m, 0, 1); A(m + r, h - m - r, Math.PI / 2); L(m, h - m - r, m, m + r, -1, 0); A(m + r, m + r, Math.PI);
  g.beginPath(); P.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = col; g.fill(); g.clip(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = soft; const tw = hair.width, th = hair.height; /* mirrored where it starts again */ for (let y = 0, j = seed; y < h; y += th, j++) for (let x = 0, i = 0; x < w; x += tw, i++) { g.save(); g.translate(x + tw / 2, y + th / 2); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); g.drawImage(hair, -tw / 2, -th / 2); g.restore(); } return `url(${c.toDataURL()})`; };
let now;
export function skin(look, t) {
  now = [look, t]; const flat = look === 'blocks', c = (flat ? B : P)[t], s = document.body.style, put = o => { for (const k in o) s.setProperty('--' + k, o[k]); }; for (const k of ['cap', 'lee', 'on', 'edge', 'ink', 'hot', 'board', 'under', 'soft']) s.setProperty('--' + k, c[k] || c.board); if (flat) return;
  if (!hair) { const i = new Image(); i.onload = () => { hair = i; if (now[0] !== 'blocks') skin(...now); }; i.src = 'assets/paint.webp'; return; }
  put(made[t] ||= { 'cap-i': cloth(44, 44, 11, c.cap, .6, 1), 'capw-i': cloth(160, 44, 11, c.cap, .6, 1), 'on-i': cloth(44, 44, 11, c.on, .6, 2), 'onw-i': cloth(92, 44, 11, c.on, .6, 2), 'hot-i': cloth(92, 92, 26, c.on, .6, 2), 'go-i': cloth(92, 92, 26, c.cap, .6, 4), 'key-i': cloth(60, 24, 7, c.cap, .5, 3), 'board-i': cloth(340, 200, 15, c.board, .42, 5), 'mid-i': cloth(330, 46, 13, c.board, .42, 7), 'long-i': cloth(1000, 46, 13, c.board, .42, 6) });
}
