// What the three places share: sky, hills, a lawn like a picture-book page, flowers.
import * as THREE from 'three';
import { B, ball, bush, cyl, daisy, mesh, thin } from './kit.js';

export const put = (g, m, x, y, z = 0, s = 1) => { m.position.set(x, y, z); m.scale.multiplyScalar(s); g.add(m); return m; };
export const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const plain = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
/** Sky from top colour to bottom colour, far behind everything. */
export function sky(g, top, low, y = 2) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0.3, top); q.addColorStop(0.62, low); q.addColorStop(1, low); x.fillStyle = q; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; put(g, new THREE.Mesh(new THREE.PlaneGeometry(80, 44), new THREE.MeshBasicMaterial({ map: t })), 0, y, -14);
}
/** A flat wavy hill: colour, height of the crest, depth, [waves, shift, size]. */
export function hill(g, color, y, z, [b, s, h]) {
  const f = new THREE.Shape(); f.moveTo(-40, -30); for (let i = 0; i <= 80; i++) { const x = i - 40; f.lineTo(x, Math.sin(x * b + s) * h); } f.lineTo(40, -30); put(g, new THREE.Mesh(new THREE.ShapeGeometry(f, 2), plain(color)), 0, y, z);
}
/** The page in front, where Pip and others stand. */
export function lawn(g, color, y, z = 0.55) { hill(g, color, y, z, [0.55, 1.2, 0.07]); }
export const cloud = (k = 1) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), plain('#ffffff', { transparent: true, opacity: 0.85 })); const g = new THREE.Group(); for (const [x, y, r] of [[-0.9, 0, 0.5], [0, 0.18, 0.78], [0.95, 0, 0.55], [0.4, -0.12, 0.6], [-0.4, -0.12, 0.55]]) put(g, m.clone(), x * k, y * k, 0, r * k); return g; };
/** A soft shadow under someone who stands on the lawn. */
export function shade(w = 0.42) { const m = new THREE.Mesh(new THREE.CircleGeometry(w, 28).scale(1, 0.28, 1), plain('#173f45', { transparent: true, opacity: 0.2, depthWrite: false })); m.renderOrder = 1; return m; }
export function flowers(g, n, seed, fn) { const rnd = dice(seed); for (let i = 0; i < n; i++) { const [x, y, z, k] = fn(rnd, i); put(g, daisy(['#ffffff', '#ffd3e4', '#ffe9a8'][i % 3], 0.26 + rnd() * 0.16), x, y, z, k ?? 1); } }
export const tree = (k, leaf = '#5db554') => mesh([cyl(0.12 * k, 0.17 * k, 1.1 * k, '#9b6a48', [0, 0.55 * k, 0], 12), B([0, 1.5 * k, 0], [0.75 * k, 0.7 * k, 0.45 * k], leaf), B([-0.45 * k, 1.2 * k, 0.1], [0.45 * k, 0.4 * k, 0.35 * k], leaf), B([0.45 * k, 1.25 * k, 0.1], [0.45 * k, 0.4 * k, 0.35 * k], leaf)]);
export const stone = (k) => mesh([B([0, 0.12 * k, 0], [0.26 * k, 0.17 * k, 0.16 * k], '#b9b3a8'), ball([0.22 * k, 0.07 * k, 0.05], [0.12 * k, 0.09 * k, 0.1 * k], '#cfc9bd')], thin);
export { bush };
/** Yellow rings where someone can go. */
export function rings(g) {
  const list = []; const mat = plain('#ffd23e'); const geo = new THREE.TorusGeometry(0.34, 0.045, 10, 36);
  return { show(at) { at.forEach((p, i) => { const m = list[i] ??= g.add(new THREE.Mesh(geo, mat)).children.at(-1); m.position.set(...p); m.visible = true; }); for (let i = at.length; i < list.length; i++) list[i].visible = false; }, tick(t) { list.forEach((m) => m.scale.setScalar(1 + Math.sin(t * 5) * 0.06)); } };
}
