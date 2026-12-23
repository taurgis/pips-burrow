// Shows and plays the burrow. The rules live in rules.js, the picture in hill.js and place.js, movement in gaits.js.
import * as THREE from 'three';
import { installToonShading } from './lib/materials.js';
import { createPip } from './pip/Pip.js';
import { LEVELS } from './levels.js';
import { sfx, toggle } from './sound.js';
import { make } from './place.js';

installToonShading();
const $ = (id) => document.getElementById(id); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const cv = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: navigator.webdriver });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(24, 1, 1, 160); const V = new THREE.Vector3(); const nothing = () => {}; let G = null; let clock = 0;
let best = null;

const tweens = new Set();
const tween = (seconds, fn, then, wait = 0) => { const t = { t: -wait, seconds, fn, then }; tweens.add(t); return t; };
const busy = () => [...tweens].some((t) => !t.idle);
const finish = () => { for (let n = 0; n < 400 && busy(); n++) for (const t of [...tweens]) if (!t.idle) { tweens.delete(t); t.fn(1); t.then?.(); } };
const say = (t) => { if ($('line').textContent !== t) $('line').textContent = t; };
function mood(pose, seconds) { G.fox.setPose(pose); G.mood = seconds; }

export function open(n = 0, saved = null) {
  close(); const lv = LEVELS[n]; const scene = new THREE.Scene(); const fox = createPip({ preset: 'high', chin: -0.1, seed: 7 + n }); fox.setCalm(calm);
  const size = new THREE.Box3().setFromObject(fox.group); const foxUnit = 1 / (size.max.y - size.min.y);
  const W = make({ fox, foxUnit, tween, sfx, say, calm, puff: (...a) => puff(scene, ...a) }, lv); scene.add(W.group); W.group.add(fox.group); G = { n, lv, scene, fox, W, s: saved?.s ?? W.first, past: saved?.past ?? [], sel: null, wait: false }; best = null; hints = 0;
  const [a, b, c] = W.light; scene.add(new THREE.HemisphereLight(a, b, 1.75)); const sun = new THREE.DirectionalLight(c, 2.0); sun.position.set(-6, 10, 14); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -8, near: 1, far: 48 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0006; scene.add(sun, sun.target);
  $('name').textContent = lv.name; $('num').textContent = lv.from ? `Idee vanaf level ${lv.from}` : `Level ${n + 1}`; $('win').hidden = true; $('show').disabled = false; document.body.dataset.place = lv.place ?? 'wei';
  W.sync(G.s); fit(); say(lv.intro); buttons();
}
let hints = 0;
export function close() { if (!G) return; tweens.clear(); G.scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); G = null; $('win').hidden = true; }

/** Look straight at the box of points that has to be seen, between the bar and the dock. */
export function fit() {
  if (!G || !cv.clientWidth) return; const vw = cv.clientWidth; const vh = cv.clientHeight; renderer.setSize(vw, vh, false); const side = vw > vh * 1.15; const W = G.W;
  const x0 = 10; const x1 = side ? vw - $('dock').offsetWidth - 24 : vw - 10; const y0 = $('bar').getBoundingClientRect().bottom + 8; const y1 = side ? vh - 10 : $('dock').getBoundingClientRect().top - 6;
  const pts = W.box.map((p) => new THREE.Vector3(...p)); const mid = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3()); const a = W.pitch * Math.PI / 180; let D = 20; camera.clearViewOffset(); camera.aspect = vw / vh; let r;
  for (let n = 0; n < 8; n++) { camera.position.set(mid.x, mid.y + Math.sin(a) * D, mid.z + Math.cos(a) * D); camera.lookAt(mid); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); r = [1e9, -1e9, 1e9, -1e9]; for (const p of pts) { const [x, y] = px(p.toArray()); r = [Math.min(r[0], x), Math.max(r[1], x), Math.min(r[2], y), Math.max(r[3], y)]; } D *= Math.max((r[1] - r[0]) / (x1 - x0), (r[3] - r[2]) / (y1 - y0)); }
  camera.setViewOffset(vw, vh, (r[0] + r[1]) / 2 - (x0 + x1) / 2, (r[2] + r[3]) / 2 - (y0 + y1) / 2, vw, vh); camera.updateMatrixWorld();
}
const px = (at) => { V.set(...at).project(camera); return [(V.x + 1) / 2 * cv.clientWidth, (1 - V.y) / 2 * cv.clientHeight]; };
const ray = new THREE.Raycaster(); const flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
/** Where a finger points, on the upright plane of the pieces. */
function spot(e) { const b = cv.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, camera); flat.constant = -G.W.plane; return ray.ray.intersectPlane(flat, V) ? { x: V.x, y: V.y, px: e.clientX, py: e.clientY } : null; }

function buttons() { $('undo').disabled = !G.past.length || !$('win').hidden; $('prev').disabled = G.n === 0; $('fore').disabled = G.n === LEVELS.length - 1; }
const see = () => (best ??= G.W.best(G.s));
function pick(id) { G.sel = id; G.W.peek(id, G.s); if (!id) G.W.peek(null, G.s); }
function go(m) {
  const g = G; const before = G.s; G.past.push(before); G.sel = null; G.wait = true; G.next = m.s; best = null; hints = 0; buttons();
  G.W.go(m, before, (line) => { if (G !== g) return; G.s = m.s; G.wait = false; buttons(); if (G.W.won(G.s)) win(); else if (line) say(line); });
}
function blocked(id) { const g = G; G.wait = true; say('Das is te dik voor het gat. Hij moet binnen blijven.'); G.W.no(id, () => { if (G === g) { G.wait = false; G.W.peek(null, G.s); } }); }
function win() {
  const g = G; $('show').disabled = true; $('undo').disabled = true; say('Iedereen woont bij zijn familie, en Pip is buiten!'); sfx.win(); confetti(); mood('jump', 9); G.party = true;
  tween(0.01, nothing, () => { if (G !== g) return; $('win').hidden = false; $('next').textContent = G.n < LEVELS.length - 1 ? 'Volgende' : 'Terug naar het begin'; $('next').focus({ preventScroll: true }); }, 2.2).idle = true;
}
export function undo() { if (!G?.past.length || !$('win').hidden) return; finish(); if (G.party) return; G.s = G.past.pop(); G.wait = false; G.sel = null; best = null; sfx.back(); G.W.sync(G.s); G.W.peek(null, G.s); say('Eén stap terug. Wie duw je nu?'); buttons(); mood('idle', 0); }
export function again() { if (G) open(G.n); }
/** Help in three steps: first which tunnel, then which side, then Pip does it. */
export function help() {
  if (!G || !$('win').hidden || G.wait || G.party) return; finish(); const r = see(); if (!r?.move) return; const m = r.move; hints++; mood('point', 1.2);
  if (G.W.first.out.length > 1) G.W.choose(m.who); const l = G.W.H.lines[m.line];
  if (hints === 1) { G.W.glow({ line: m.line }); say(l.kind === 'shaft' ? 'Probeer de schacht eens.' : 'Kijk eens naar deze tunnel.'); return; }
  if (hints === 2) { G.W.glow({ line: m.line, side: m.side }); say('Van deze kant!'); return; }
  G.wait = true; pick({ line: m.line, side: m.side }); const g = G; tween(0.01, nothing, () => { if (G === g) go(m); }, calm ? 0.5 : 0.9);
}
function puff(S, at, n = 9, color = '#ffffff', big = 1) {
  if (calm) return; const geo = new THREE.SphereGeometry(1, 8, 6); const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const list = Array.from({ length: n }, (_, k) => { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(0); S.add(m); return { m, a: k / n * 6.28, d: (0.35 + Math.random() * 0.4) * big, u: (0.4 + Math.random() * 0.7) * big, r: (0.05 + Math.random() * 0.06) * big ** 0.5 }; });
  tween(0.7 * big, (k) => { mat.opacity = 0.95 * (1 - k); for (const c of list) { c.m.position.set(at[0] + Math.cos(c.a) * c.d * k, at[1] + Math.sin(k * Math.PI) * c.u - k * k * 0.3 * big, at[2] + Math.sin(c.a) * c.d * k * 0.6); c.m.scale.setScalar(c.r); } }, () => list.forEach((c) => S.remove(c.m))).idle = true;
}
function confetti() {
  if (calm) return; const geo = new THREE.PlaneGeometry(0.13, 0.2); const S = G.scene; const col = ['#ff6f61', '#19b8d0', '#ffc531', '#a27be8', '#5fbf4d']; const low = G.W.box[0][1]; const top = Math.max(...G.W.box.map((p) => p[1])) + 1;
  const list = Array.from({ length: 80 }, (_, k) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col[k % 5], side: THREE.DoubleSide })); S.add(m); return { m, x: (Math.random() - 0.5) * 7, y: top + Math.random() * 4, z: 1.6 + Math.random(), s: Math.random() * 6 }; });
  tween(3.4, (k) => list.forEach((c) => { c.m.position.set(c.x + Math.sin(k * 9 + c.s) * 0.3, c.y - k * (top - low + 5), c.z); c.m.rotation.set(k * 14 + c.s, k * 9, c.s); }), () => list.forEach((c) => S.remove(c.m))).idle = true;
}

// ---- fingers: hold to see who would come out, let go to push, slide away to change your mind -------------------------
let touch = null;
function onFox(e) { const b = new THREE.Box3().setFromObject(G.fox.group); const [x0, y1] = px([b.min.x, b.min.y, b.max.z]); const [x1, y0] = px([b.max.x, b.max.y, b.max.z]); const r = cv.getBoundingClientRect(); const x = e.clientX - r.left; const y = e.clientY - r.top; return x > x0 && x < x1 && y > y0 && y < y1; }
const same = (a, b) => a && b && a.line === b.line && a.side === b.side;
cv.addEventListener('pointerdown', (e) => {
  if (!G || touch || !$('win').hidden || G.party) return; finish(); if (G.party || G.wait) return; try { cv.setPointerCapture(e.pointerId); } catch { /* a finger that is already gone */ }
  const p = spot(e); const id = p && G.W.hit(p.x, p.y); touch = { id: e.pointerId, p }; G.W.glow(null);
  if (id?.me !== undefined) { if (G.W.first.out.length > 1) { G.W.choose(id.me); sfx.pick(); say(id.me === G.W.chosen() ? 'Die gaat erin. Bij welke pijl?' : ''); } else if (onFox(e)) help(); else say('Tik op een tunnel. Links of rechts erin?'); touch.done = true; return; }
  if (!id) { if (onFox(e)) help(); touch.done = true; return; } touch.at = id; sfx.pick(); pick(id);
});
cv.addEventListener('pointermove', (e) => { if (!touch || e.pointerId !== touch.id || touch.done || !G) return; const p = spot(e); const id = p && G.W.hit(p.x, p.y); const now = id && id.me === undefined ? id : null; if (!now && touch.at) { touch.at = null; pick(null); say('Laat maar los, dan gebeurt er niets.'); } else if (now && !same(now, touch.at)) { touch.at = now; pick(now); } });
const up = (e) => { if (!touch || e.pointerId !== touch.id) return; const t = touch; touch = null; if (!G || t.done) return; if (e.type === 'pointercancel' || !t.at) { pick(null); return; } const m = G.W.move(G.s, t.at); if (m) go(m); else blocked(t.at); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---- every frame ------------------------------------------------------------------------------------------------------
let last = 0;
export function step(dt) {
  clock += dt; for (const t of [...tweens]) { if (!tweens.has(t)) continue; t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.seconds); t.fn(k); if (k >= 1) { tweens.delete(t); t.then?.(); } if (!G) return; }
  if (G.mood > 0 && (G.mood -= dt) <= 0) G.fox.setPose('idle'); G.fox.update(dt); G.W.tick(clock, dt, busy() || G.party); if (G.party && !calm && !busy()) G.W.cheer(clock);
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!G || document.hidden || !cv.clientWidth) return; step(dt); if (G) renderer.render(G.scene, camera); }
requestAnimationFrame(frame); export const draw = () => renderer.render(G.scene, camera);
new ResizeObserver(() => { if (G) fit(); }).observe(cv);
export const sound = toggle;
export const state = () => (G ? { n: G.n, s: G.wait && G.next ? G.next : G.s, past: G.past, won: G.W.won(G.s) } : null);
/** For the tests only. */
export const test = { push: (line, side) => { const m = G.W.move(G.s, { line, side }); if (m) go(m); return !!m; }, G: () => G, px, best: () => { best = null; return see(); }, finish, busy, step, camera, calls: () => renderer.info.render };
