// How everybody moves. Pure numbers on the parts of animals.js; distance decides the step, so that feet stay where they stand.
// Sources: docs/research/animals.md (rabbit: bounds, hind feet land in front of the fore feet; mole: diagonal legs together, turns by a somersault;
// hedgehog: a stiff-legged walk, one foot after the other, curls up when it falls; toad: walks, and hops when it is in a hurry; badger: rolls from side to side).
import * as THREE from 'three';
const mix = (a, b, k) => a + (b - a) * k; const clamp = (k) => Math.min(1, Math.max(0, k)); const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
/** Through the points [at, value], smooth between them, round and round. */
const wave = (f, pts) => { for (let i = 0; i < pts.length; i++) { const [a, v] = pts[i]; const [b, w] = pts[i + 1] ?? [pts[0][0] + 1, pts[0][1]]; if (f >= a && f <= b) return mix(v, w, ease((f - a) / (b - a))); } return pts[0][1]; };
// stride: the ground one round of the legs covers. legs: when each foot starts to stand. duty: part of the round that it stands.
const WALK = {
  mole: { stride: 0.34, duty: 0.55, legs: { HL: 0, FR: 0, HR: 0.5, FL: 0.5 }, bob: 0.008, roll: 0.05, yaw: 0.09 },
  hedgehog: { stride: 0.32, duty: 0.62, legs: { HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 }, bob: 0.018, roll: 0.03, yaw: 0.03 },
  toad: { stride: 0.42, duty: 0.6, legs: { HL: 0, FR: 0.06, HR: 0.5, FL: 0.56 }, bob: 0.02, roll: 0.025, yaw: 0.05 },
  badger: { stride: 0.46, duty: 0.6, legs: { HL: 0, FL: 0.22, HR: 0.5, FR: 0.72 }, bob: 0.015, roll: 0.085, yaw: 0.04 },
};
const BOUND = { rabbit: { stride: 0.52, high: 0.1 }, squirrel: { stride: 0.52, high: 0.1 }, mouse: { stride: 0.35, high: 0.09 } };
/** Everything back to standing still. */
export function rest(p) { if (!p.parts) return; const q = p.parts; q.root.position.set(0, 0, 0); q.root.rotation.set(0, 0, 0); q.root.scale.set(1, 1, 1); for (const n of ['HL', 'HR', 'FL', 'FR', 'tail', 'head', 'earL', 'earR']) if (q[n]) { q[n].rotation.set(0, 0, 0); q[n].position.copy(q[n].userData.at); q[n].scale.set(1, 1, 1); } if (q.ball) { q.ball.visible = false; q.root.visible = true; } }
/** The step after `far` units of ground. amt 0..1: how much it is walking (0 = standing still). */
export function step(p, far, amt = 1) {
  if (!p.parts) { const b = Math.abs(Math.sin(far * Math.PI / 0.4)); p.lift = b * 0.05 * amt; p.squash = 1 - (1 - b) * 0.05 * amt; return; }
  rest(p); const q = p.parts; far /= p.size; const w = WALK[p.kind];
  if (w) { const f = far / w.stride; for (const [n, at] of Object.entries(w.legs)) { const g = ((f + at) % 1 + 1) % 1; const reach = w.stride * w.duty / 2; const stand = g < w.duty; const z = stand ? mix(reach, -reach, g / w.duty) : mix(-reach, reach, ease((g - w.duty) / (1 - w.duty))); const len = q[n].userData.at.y; const up = stand ? 0 : Math.sin((g - w.duty) / (1 - w.duty) * Math.PI) * 0.055; if (p.kind === 'mole' && n[0] === 'F') { q[n].rotation.y = -(n[1] === 'R' ? 1 : -1) * z * 3.4 * amt; q[n].position.y += up * 0.6 * amt; } else if (p.kind === 'toad' && n[0] === 'H') { q[n].position.z += z * 0.9 * amt; q[n].position.y += up * amt; } else { q[n].rotation.x = -Math.asin(clamp(Math.abs(z) / len * 0.85) * Math.sign(z)) * amt; q[n].position.y += up * amt; } }
    const s = Math.sin(f * 2 * Math.PI); q.root.position.y = Math.abs(Math.cos(f * 2 * Math.PI)) * w.bob * amt; q.root.rotation.z = s * w.roll * amt; q.root.rotation.y = s * w.yaw * amt; q.head.rotation.y = -s * w.yaw * amt; if (p.kind === 'hedgehog' || p.kind === 'badger') q.head.rotation.x = 0.14 * amt; if (q.tail) q.tail.rotation.z = -s * 0.2 * amt; return; }
  const b = BOUND[p.kind]; const f = ((far / b.stride) % 1 + 1) % 1; const y = f > 0.12 && f < 0.62 ? Math.sin((f - 0.12) / 0.5 * Math.PI) * b.high : 0;
  q.root.position.y = y * amt; q.root.rotation.x = wave(f, [[0, -0.05], [0.18, -0.24], [0.4, 0], [0.6, 0.2], [0.85, 0.05]]) * amt;
  const hind = wave(f, [[0, -0.75], [0.22, 0.85], [0.45, 0.8], [0.78, -0.7]]) * amt; const fore = wave(f, [[0, 0.35], [0.42, -0.8], [0.62, -0.25], [0.8, 0.6]]) * amt; q.HL.rotation.x = q.HR.rotation.x = hind; q.FL.rotation.x = fore; q.FR.rotation.x = fore * 0.85; // the fore feet land one just after the other
  q.head.rotation.x = -q.root.rotation.x * 0.7; ears(q, 1.0 * amt + y * 2); if (q.tail && p.kind !== 'mouse') q.tail.rotation.x = -0.18 * amt - q.root.rotation.x * 0.8;
}
export function ears(q, k) { if (q.earL) q.earL.rotation.x = q.earR.rotation.x = -Math.min(1.25, k); }
/** In the air, k 0..1: gather, stretch, land. `twist` -1..1 is the joy jump of a rabbit. */
export function fly(p, k, twist = 0, free = 1) {
  if (!p.parts) { p.squash = k < 0.12 ? 1 - Math.sin(k / 0.12 * Math.PI) * 0.14 : k > 0.9 ? 1 - (k - 0.9) * 1.6 : mix(1, 1.05, free); p.lift = 0; return; }
  rest(p); const q = p.parts; const a = ease(k / 0.18); const down = ease((k - 0.55) / 0.3); const pitch = mix(-0.5, 0.42, ease(k / 0.95)) * a * mix(0.2, 1, free); q.root.rotation.x = p.kind === 'mole' ? pitch * 0.35 : pitch;
  q.HL.rotation.x = q.HR.rotation.x = mix(1.15, -0.7, down) * a; q.FL.rotation.x = q.FR.rotation.x = mix(-0.4, -1.0, down) * a; if (p.kind === 'mole') { q.FL.rotation.set(0, -0.5 * a, 0.5 * a); q.FR.rotation.set(0, 0.5 * a, -0.5 * a); q.HL.rotation.set(0.4 * a, 0, -0.5 * a); q.HR.rotation.set(0.4 * a, 0, 0.5 * a); }
  if (p.kind === 'rabbit' && twist) { const s = Math.sin(clamp((k - 0.15) / 0.6) * Math.PI) * free; q.root.rotation.z = s * 0.5 * twist; q.head.rotation.y = -s * 0.5 * twist; q.HL.rotation.z = q.HR.rotation.z = s * 0.45 * twist; } ears(q, mix(1.15, mix(0.9, 0.2, down) * a, free)); q.head.rotation.x = -q.root.rotation.x * 0.6; if (q.tail && p.kind === 'squirrel') q.tail.rotation.x = -0.3 * a * (1 - down);
}
/** Knees bent: just before a leap and just after it. k 0..1..0 comes from outside. */
export function crouch(p, k) { if (!p.parts) { p.squash = 1 - 0.14 * k; p.lift = 0; return; } rest(p); const q = p.parts; q.root.scale.set(1 + 0.08 * k, 1 - 0.16 * k, 1 + 0.05 * k); ears(q, 1.2 * k); }
/** The hedgehog tucks its nose in, pulls its feet up, and is a ball (k = 1). */
export function curl(p, k) { rest(p); const q = p.parts; const a = ease(k / 0.75); if (k >= 0.75) { q.root.visible = false; q.ball.visible = true; q.ball.scale.setScalar(mix(0.9, 1, (k - 0.75) * 4)); return; } q.head.rotation.x = 1.15 * a; q.head.position.y -= 0.09 * a; q.head.position.z -= 0.13 * a; for (const n of ['HL', 'HR', 'FL', 'FR']) q[n].scale.setScalar(1 - 0.75 * a); q.root.rotation.x = 0.2 * a; q.root.position.y = 0.09 * a; q.root.scale.set(1 + 0.03 * a, 1 + 0.06 * a, 1 - 0.12 * a); }
/** A mole turns round by rolling head over heels. */
export function tumble(p, k) { rest(p); const q = p.parts; const a = k * Math.PI * 2; const h = 0.26; q.root.rotation.x = a; q.root.position.set(0, h - h * Math.cos(a) + Math.sin(k * Math.PI) * 0.06, -h * Math.sin(a)); q.head.rotation.x = Math.sin(k * Math.PI) * 0.7; }
/** Quiet life while nothing happens: breathing, a nose that sniffs, an ear that turns. */
export function idle(p, t, n) { if (!p.parts) return; const q = p.parts; const b = Math.sin(t * 2.1 + n * 1.7); q.root.scale.y = 1 + b * 0.014; const g = (t * 0.23 + n * 0.37) % 1; const look = g < 0.22 ? Math.sin(g / 0.22 * Math.PI) : 0; q.head.rotation.y = look * (n % 2 ? 0.45 : -0.45); q.head.rotation.x = p.kind === 'mole' ? -0.12 + Math.sin(t * 7 + n) * 0.05 * (look ? 1 : 0.3) : Math.sin(t * 1.1 + n) * 0.03; if (q.earL && p.kind === 'rabbit') { q.earL.rotation.z = Math.max(0, Math.sin(t * 0.9 + n * 2.2) - 0.8) * 1.6; q.earR.rotation.x = -Math.max(0, Math.sin(t * 0.7 + n) - 0.75) * 1.5; } if (p.kind === 'toad') q.body.scale.y = 1 + Math.sin(t * 5 + n) * 0.012; if (p.kind === 'squirrel') q.tail.rotation.z = Math.sin(t * 1.6) * 0.06; }
export { clamp, ease, mix };
