// Starts the tunnel before anything else is fetched, and puts the logo in its place. loading.to(0 to 1): how much of the game is here. await loading.out(): drive out into the open.
import { logo } from './logo.js'; import { tunnel } from './tunnel.js';
document.querySelector('#title h1').innerHTML = logo(window.LOOK);
const c = document.querySelector('#load canvas'), W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio, 2, Math.sqrt(1.9e6 / (W * H))); const flat = window.LOOK === 'blocks'; let end; const gone = new Promise(r => { end = r; }); let send;
if (c.transferControlToOffscreen && window.Worker) { const w = new Worker(new URL('./tunnel.js', import.meta.url), { type: 'module' }), o = c.transferControlToOffscreen(); w.onmessage = () => { end(); setTimeout(() => w.terminate(), 500); }; w.onerror = () => end(); w.postMessage({ canvas: o, W, H, d, flat }, [o]); send = m => w.postMessage(m); }
else { const a = tunnel(c, W, H, d, end, flat); send = async m => (m.out ? (await a).out() : (await a).to(m.to)); }
window.loading = { to(p) { send({ to: p }); }, out() { send({ out: 1 }); return Promise.race([gone, new Promise(r => setTimeout(r, 6000))]); } };
