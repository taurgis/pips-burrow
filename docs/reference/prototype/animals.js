// Who lives in the hill. Every animal has a body, a head, a tail and four legs of its own, so that it can really walk.
// They look along +z. Everybody fits in a circle of 0.46 around its middle: then two neighbours can turn round without touching.
import * as THREE from 'three';
import { tube } from './lib/animal-geo.js';
import { B, INK, ball, both, box, coin, dark, eyes, light, mesh, paintFlat, thin } from './kit.js';

const cone = (r, h, color, at, rot = [0, 0, 0], n = 8) => paintFlat(new THREE.ConeGeometry(r, h, n).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...at), color);
const donut = (R, r, color, at, rot = [0, 0, 0], arc = Math.PI * 2) => paintFlat(new THREE.TorusGeometry(R, r, 8, 24, arc).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...at), color);
const smile = (y, z, r = 0.05) => donut(r, 0.012, INK, [0, y, z], [0, 0, Math.PI], Math.PI);
export const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); return g; };
const spine = (at, d, h, color) => { const g = new THREE.ConeGeometry(0.05, h, 6).translate(0, h * 0.3, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); return paintFlat(g.translate(...at), color); };

/** parts: body, head, tail = [geometries, pivot]; ears = [geometries for the right one, pivot]; legs front and back = { at: pivot, len, r, foot: [w, h, l], c, f } */
function build(kind, d) {
  const o = new THREE.Group(); const root = new THREE.Group(); root.name = 'root'; o.add(root); const hang = (name, [geos, at = [0, 0, 0]], up = root) => { const g = group(mesh(geos, thin)); g.name = name; g.position.set(...at); up.add(g); return g; };
  hang('body', d.body); const head = hang('head', d.head); if (d.tail) hang('tail', d.tail); if (d.ears) for (const s of [1, -1]) hang(s > 0 ? 'earR' : 'earL', [d.ears[0](s), [d.ears[1][0] * s, d.ears[1][1], d.ears[1][2]]], head);
  for (const [n, l] of [['F', d.front], ['H', d.hind]]) for (const s of [1, -1]) { const [x, y, z] = l.at; const geos = l.make ? l.make(s) : [ball([0, -l.len * 0.45, 0], [l.r, l.len * 0.62, l.r * 1.1], l.c), B([0, -l.len + l.foot[1], l.foot[2] * 0.35], l.foot, l.f ?? l.c)]; hang(n + (s > 0 ? 'R' : 'L'), [geos, [x * s, y, z]]); }
  if (d.ball) { const b = group(mesh(d.ball, thin)); b.name = 'ball'; b.position.y = 0.36; b.visible = false; o.add(b); }
  o.userData = { kind }; return o;
}

const MAKE = {
  rabbit() { const c = '#ffd9e4'; const p = '#ff8fb0'; const w = '#ffffff'; return {
    body: [[B([0, 0.29, -0.15], [0.23, 0.25, 0.23], c), B([0, 0.27, 0.06], [0.175, 0.19, 0.19], c), B([0, 0.22, 0.11], [0.13, 0.15, 0.15], w)]], tail: [[B([0, 0, 0], [0.085, 0.085, 0.075], w)], [0, 0.34, -0.37]],
    head: [[B([0, 0.07, 0.03], [0.215, 0.19, 0.185], c), ...both((s) => [ball([0.13 * s, 0.01, 0.16], [0.05, 0.03, 0.03], p)]), ...eyes(0.085, 0.1, 0.165, 0.052, 0.008), ball([0, 0.045, 0.215], [0.032, 0.024, 0.024], p), box(0.045, 0.045, 0.02, 0.008, w, [0, -0.025, 0.205])], [0, 0.46, 0.16]],
    ears: [(s) => [B([0.03 * s, 0.17, -0.02], [0.07, 0.2, 0.045], c, { rot: [0, 0, -0.16 * s] }), ball([0.032 * s, 0.17, 0.018], [0.038, 0.14, 0.025], p, { rot: [0, 0, -0.16 * s] })], [0.075, 0.21, -0.02]],
    front: { at: [0.09, 0.2, 0.17], len: 0.2, r: 0.05, foot: [0.062, 0.045, 0.08], c, f: w }, hind: { at: [0.17, 0.2, -0.16], len: 0.2, r: 0.1, foot: [0.075, 0.045, 0.15], c, f: w } }; },
  mole() { const c = '#5a62b8'; const p = '#ffa7b5'; return {
    body: [[B([0, 0.28, -0.1], [0.27, 0.25, 0.32], c), B([0, 0.2, 0.05], [0.2, 0.15, 0.22], light(c, 0.35))]], tail: [[ball([0, 0.05, -0.02], [0.025, 0.07, 0.025], p)], [0, 0.36, -0.4]],
    head: [[B([0, 0.03, 0.02], [0.2, 0.19, 0.2], c), B([0, -0.02, 0.17], [0.11, 0.085, 0.11], light(c, 0.35)), ball([0, 0.01, 0.275], [0.062, 0.05, 0.045], '#ff6f91'), ...eyes(0.085, 0.11, 0.165, 0.036, 0.005), ...both((s) => [donut(0.06, 0.012, INK, [0.085 * s, 0.11, 0.19])]), donut(0.025, 0.01, INK, [0, 0.12, 0.2], [0, 0, 0], Math.PI)], [0, 0.34, 0.15]],
    front: { at: [0.2, 0.2, 0.12], make: (s) => [ball([0.05 * s, -0.05, 0.03], [0.07, 0.06, 0.07], c), B([0.12 * s, -0.12, 0.08], [0.1, 0.045, 0.1], p), ...[-1, 0, 1].map((k) => ball([(0.13 + k * 0.05) * s, -0.13, 0.18], [0.02, 0.025, 0.045], '#fff3ea'))] },
    hind: { at: [0.17, 0.14, -0.22], len: 0.14, r: 0.07, foot: [0.07, 0.035, 0.1], c, f: p } }; },
  hedgehog() { const c = '#b9713a'; const list = [B([0, 0.33, -0.08], [0.28, 0.26, 0.3], '#8a4f28')]; for (let i = 0; i < 90; i++) { const y = 1 - (i + 0.5) / 90 * 1.25; const a = i * 2.39996; const r = Math.sqrt(Math.max(0, 1 - y * y)); const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.66 || (d.z > 0.3 && y < 0.1)) continue; list.push(spine([d.x * 0.27, 0.33 + d.y * 0.25, d.z * 0.29 - 0.08], d.clone().add(new THREE.Vector3(0, 0.1, -0.45)).normalize(), 0.15, i % 2 ? c : '#e0a05c')); }
    const bl = [B([0, 0, 0], [0.27, 0.27, 0.27], '#8a4f28')]; for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + 0.5) / 70; const a = i * 2.39996; const r = Math.sqrt(1 - y * y); const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); bl.push(spine([d.x * 0.26, d.y * 0.26, d.z * 0.26], d, 0.14, i % 2 ? c : '#e0a05c')); }
    return { body: [[...list, B([0, 0.24, 0.0], [0.22, 0.17, 0.27], '#ffe6c4')]], ball: bl,
      head: [[B([0, 0.03, 0], [0.19, 0.18, 0.17], '#ffe6c4'), cone(0.1, 0.2, '#ffe6c4', [0, 0, 0.17], [Math.PI / 2, 0, 0], 14), ball([0, 0.01, 0.265], [0.045, 0.04, 0.035], INK), ...eyes(0.085, 0.085, 0.13, 0.045, 0.008), ...both((s) => [B([0.15 * s, 0.14, -0.03], [0.06, 0.06, 0.03], '#d99a63'), ball([0.13 * s, 0, 0.11], [0.04, 0.026, 0.026], '#ff9d8a')])], [0, 0.31, 0.17]],
      front: { at: [0.12, 0.15, 0.1], len: 0.15, r: 0.045, foot: [0.06, 0.035, 0.08], c: '#e8c79c' }, hind: { at: [0.13, 0.15, -0.2], len: 0.15, r: 0.05, foot: [0.06, 0.035, 0.09], c: '#e8c79c' } }; },
  toad() { const c = '#7dbb42'; const b = '#dff0a8'; return {
    body: [[B([0, 0.24, -0.08], [0.3, 0.2, 0.29], c), B([0, 0.18, 0.06], [0.24, 0.14, 0.22], b), ...[[0.12, 0.42, -0.1], [-0.14, 0.41, -0.05], [0.02, 0.43, -0.2], [0.2, 0.36, -0.22], [-0.21, 0.35, -0.2]].map((p) => ball(p, [0.035, 0.025, 0.035], dark(c, 0.8)))]],
    head: [[B([0, 0.02, 0], [0.26, 0.15, 0.2], c), B([0, -0.05, 0.05], [0.22, 0.08, 0.17], b), ...both((s) => [B([0.14 * s, 0.16, 0.04], [0.095, 0.095, 0.085], c)]), ...eyes(0.14, 0.175, 0.095, 0.066, 0.01), donut(0.16, 0.012, INK, [0, 0.055, 0.16], [0.35, 0, Math.PI + 0.35], Math.PI - 0.7)], [0, 0.3, 0.18]],
    front: { at: [0.21, 0.17, 0.13], len: 0.17, r: 0.05, foot: [0.075, 0.03, 0.085], c, f: light(c, 0.2) }, hind: { at: [0.26, 0.16, -0.16], make: () => [B([0.02, -0.03, 0.05], [0.09, 0.1, 0.16], c), B([0.05, -0.13, 0.1], [0.075, 0.03, 0.13], light(c, 0.2))].map((g) => g) } }; },
  badger() { const c = '#9aa1ad'; const k = '#3b3f4b'; const w = '#ffffff'; return {
    body: [[B([0, 0.4, -0.08], [0.41, 0.33, 0.37], c), B([0, 0.3, 0.02], [0.33, 0.24, 0.33], '#5a5f6b')]], tail: [[B([0, 0, 0], [0.08, 0.09, 0.05], w)], [0, 0.42, -0.42]],
    head: [[B([0, 0.05, 0], [0.25, 0.2, 0.2], w), ...both((s) => [B([0.12 * s, 0.07, 0.05], [0.065, 0.17, 0.17], k), B([0.19 * s, 0.22, -0.06], [0.06, 0.06, 0.04], k), ball([0.195 * s, 0.225, -0.025], [0.03, 0.035, 0.025], w)]), B([0, -0.02, 0.15], [0.12, 0.085, 0.1], w), ball([0, 0.02, 0.245], [0.05, 0.038, 0.032], INK), ...eyes(0.115, 0.1, 0.185, 0.04, 0.006), smile(-0.05, 0.24, 0.035)], [0, 0.55, 0.19]],
    front: { at: [0.2, 0.22, 0.12], len: 0.22, r: 0.09, foot: [0.1, 0.045, 0.11], c: k }, hind: { at: [0.22, 0.22, -0.2], len: 0.22, r: 0.1, foot: [0.1, 0.045, 0.11], c: k } }; },
  mouse() { const c = '#c9b8f0'; const p = '#ff9dc0'; return {
    body: [[B([0, 0.21, -0.1], [0.18, 0.17, 0.21], c), B([0, 0.16, 0], [0.12, 0.11, 0.16], '#ffffff')]], tail: [[tube({ path: [[0, 0, 0], [0.12, -0.05, -0.08], [0.28, -0.06, 0], [0.33, 0.05, 0.12]], steps: 14, ring: 8, radius: (t) => 0.026 - t * 0.012, color: (t, th, o) => o.set(p) })], [0, 0.14, -0.28]],
    head: [[B([0, 0.02, 0.02], [0.17, 0.15, 0.16], c), ...eyes(0.07, 0.05, 0.135, 0.042, 0.006), ball([0, -0.01, 0.185], [0.03, 0.026, 0.026], '#ff6f91'), ...both((s) => [box(0.12, 0.01, 0.01, 0.004, INK, [0.14 * s, -0.02, 0.14])])], [0, 0.36, 0.1]], ears: [(s) => [B([0.03 * s, 0.05, 0], [0.12, 0.12, 0.04], c), ball([0.03 * s, 0.05, 0.03], [0.08, 0.08, 0.03], p)], [0.13, 0.14, -0.02]],
    front: { at: [0.07, 0.13, 0.08], len: 0.13, r: 0.035, foot: [0.045, 0.03, 0.06], c: p }, hind: { at: [0.11, 0.13, -0.14], len: 0.13, r: 0.06, foot: [0.05, 0.03, 0.09], c, f: p } }; },
  squirrel() { const c = '#b8502c'; const w = '#fff3e0'; return {
    body: [[B([0, 0.29, -0.06], [0.19, 0.24, 0.19], c), B([0, 0.27, 0.05], [0.13, 0.18, 0.12], w)]], tail: [[B([0.04, 0.1, -0.04], [0.11, 0.2, 0.1], c, { rot: [-0.2, 0, -0.35] }), B([0.13, 0.4, -0.02], [0.15, 0.22, 0.12], '#d9713f', { rot: [0.1, 0, -0.1] }), B([0.18, 0.62, 0.02], [0.13, 0.12, 0.1], '#e98d55'), B([0.27, 0.6, 0.03], [0.07, 0.08, 0.07], '#e98d55')], [0.08, 0.14, -0.2]],
    head: [[B([0, 0.06, 0.02], [0.18, 0.165, 0.165], c), B([0, 0.01, 0.12], [0.09, 0.06, 0.07], w), ball([0, 0.035, 0.185], [0.03, 0.024, 0.024], INK), ...eyes(0.075, 0.085, 0.145, 0.046, 0.007), smile(-0.005, 0.18, 0.03)], [0, 0.5, 0.08]], ears: [(s) => [B([0.01 * s, 0.06, 0], [0.05, 0.09, 0.035], c), cone(0.026, 0.13, dark(c, 0.7), [0.015 * s, 0.17, 0])], [0.1, 0.18, 0]],
    front: { at: [0.1, 0.24, 0.1], len: 0.24, r: 0.045, foot: [0.05, 0.035, 0.07], c }, hind: { at: [0.13, 0.16, -0.08], len: 0.16, r: 0.085, foot: [0.06, 0.035, 0.13], c } }; },
};
export const KINDS = [null, 'rabbit', 'mole', 'hedgehog', 'rabbit', 'mole', 'hedgehog', 'squirrel', 'mouse', 'badger', 'toad'];
export const MANY = { 1: 'konijnen', 2: 'mollen', 3: 'egels', 10: 'padden' };
export const NAME = ['Pip', 'een konijn', 'een mol', 'een egel', 'het konijntje', 'het molletje', 'het egeltje', 'Eekhoorn', 'Muis', 'Das', 'een pad'];
const made = {};
/** A fresh animal; the shapes are shared. `parts` finds a leg or an ear by its name. */
export function animal(c) { const kind = KINDS[c]; const o = (made[kind] ??= build(kind, MAKE[kind]())).clone(); const parts = {}; o.traverse((x) => { if (x.name) { parts[x.name] = x; x.userData.at = x.position.clone(); } }); if (c > 3 && c < 7) { const q = new THREE.Group(); o.scale.setScalar(0.66); q.add(o); return { o: q, parts, kind, size: 0.66 }; } return { o, parts, kind, size: 1 }; }
/** Only the face, for a name sign. */
export function face(c) { const { parts } = animal(c); parts.head.position.set(0, 0, 0); return parts.head; }
/** A round button with an arrow, at the mouth of a tunnel. dir 1 points right, 2 down, -2 up. */
export function arrow(dir) { const s = new THREE.Shape(); s.moveTo(0.13, 0); s.lineTo(-0.07, 0.15); s.lineTo(-0.07, -0.15); s.lineTo(0.13, 0); const t = paintFlat(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }).rotateZ({ 1: 0, '-1': Math.PI, 2: -Math.PI / 2, '-2': Math.PI / 2 }[dir]), INK); return group(mesh([coin(0.27, 0.1, '#ffd23e'), t.translate(0, 0, 0.05)], thin)); }
