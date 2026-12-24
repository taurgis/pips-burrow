/**
 * @file What stands on the painted land (`vista.js`): trees round and pointed,
 * crowns of a wood, tall trunks, ferns, reeds, lights in the dark and the
 * glints of still water. Each adds its triangles, with their colours, to what
 * it is given.
 */

import { Color, Vector3 } from 'three';
import { random } from './shapes.js';
import { on, step, SUN, WHITE, WIDE } from './vista-ground.js';

/** Heights of a trunk above its foot: close together at the foot, where it flares. */
const TALL = [[-0.1, 0.5, 3.5, 13], [-0.1, 0.25, 0.8, 2.5, 6, 13], [-0.1, 0.12, 0.35, 0.8, 1.8, 3.5, 7, 13]];

/**
 * A tall trunk that leaves the picture: round by its colours, light down the
 * left side, furrows in the bark, moss round its flared foot.
 */
export function bole(made, [x, y, z], [wide, lean], ridge, air, detail) {
  const sides = [3, 4, 6][detail.level];
  const heights = TALL[detail.level];
  const dark = new Color(ridge.bark.dark);
  const light = new Color(ridge.bark.light);
  const moss = new Color(ridge.fields[0]);
  const mix = new Color();
  const spot = new Vector3();
  const at = (i, j) => {
    const up = heights[j];
    const turn = (i / sides - 0.5) * Math.PI;
    const flare = Math.max(0, 1 - up / (wide * 3.5)) ** 2;
    const r = wide * (1 + flare * 1.3 - Math.min(0.25, up * 0.015));
    spot.set(Math.sin(turn), 0.1, Math.cos(turn)).normalize();
    mix.copy(dark).lerp(light, step(-0.45, 0.9, spot.dot(SUN)));
    // Every other edge of the bark is a furrow.
    if (i % 2 === 1) mix.multiplyScalar(0.86);
    mix.lerp(moss, (1 - step(0, 0.3 + wide, up)) * 0.6);
    mix.lerp(air, ridge.haze + (1 - ridge.haze) * (1 - step(0, ridge.mist, up)) * 0.45);
    return { point: [x + lean * up * 0.1 + Math.sin(turn) * r, y + up, z + Math.cos(turn) * r * 0.5], colour: mix.clone() };
  };
  for (let j = 0; j < heights.length - 1; j += 1) {
    for (let i = 0; i < sides; i += 1) {
      const quad = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      for (const k of [0, 1, 2, 0, 2, 3]) made.add(quad[k].point, quad[k].colour);
    }
  }
}

/** A fern: fronds that arch out from one foot, each dark below and light at its tip. */
export function fern(made, [x, y, z], size, leaf, haze, air, detail) {
  const fronds = [3, 5, 7][detail.level];
  const dark = new Color(leaf.dark).lerp(air, haze);
  const light = new Color(leaf.light).lerp(air, haze);
  for (let n = 0; n < fronds; n += 1) {
    const share = n / (fronds - 1) - 0.5;
    const tip = [x + share * size * 2.1, y + size * (1.05 - Math.abs(share) * 1.2), z + 0.06 + (n % 2) * 0.02];
    const bend = [x + share * size * 0.8, y + size * (0.95 - Math.abs(share) * 0.5), z + 0.07];
    const mid = n % 2 ? dark : light;
    made.add([x - size * 0.06, y, z], dark);
    made.add([bend[0] - size * 0.12, bend[1], bend[2]], mid);
    made.add([bend[0] + size * 0.12, bend[1] - size * 0.12, bend[2]], dark);
    made.add([bend[0] - size * 0.12, bend[1], bend[2]], mid);
    made.add(tip, light);
    made.add([bend[0] + size * 0.12, bend[1] - size * 0.12, bend[2]], mid);
  }
}

/** A round tree with its shadow on the ridge: light on the left, dark below on the right. */
export function tree(made, [x, y, z], size, [wide, high], leaf, haze, air, detail) {
  const sides = [5, 6, 8][detail.level];
  const rings = [2, 3, 4][detail.level];
  const dark = new Color(leaf.dark);
  const light = new Color(leaf.light);
  const trunk = new Color('#7a5638').lerp(air, haze);
  const mix = new Color();
  const spot = new Vector3();
  const at = (ring, side) => {
    const tip = (ring / rings) * Math.PI;
    const turn = (side / sides) * Math.PI * 2;
    spot.set(Math.sin(tip) * Math.cos(turn), Math.cos(tip), Math.sin(tip) * Math.sin(turn));
    const lit = step(-0.35, 0.85, spot.dot(SUN));
    mix.copy(dark).lerp(light, lit);
    if (lit > 0.85) mix.lerp(WHITE, (lit - 0.85) * 0.9);
    return { point: [x + spot.x * size * wide, y + size * (high + 0.27) + spot.y * size * high, z + spot.z * size * 0.6], colour: mix.lerp(air, haze).clone() };
  };
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < sides; s += 1) {
      const quad = [at(r, s), at(r, s + 1), at(r + 1, s + 1), at(r + 1, s)];
      // At the two tips two corners are one.
      const faces = r === 0 ? [0, 2, 3] : r === rings - 1 ? [0, 1, 3] : [0, 1, 2, 0, 2, 3];
      for (const k of faces) made.add(quad[k].point, quad[k].colour);
    }
  }
  const w = size * 0.11;
  const stem = [[x - w, y - size * 0.1, z], [x + w, y - size * 0.1, z], [x + w, y + size * 0.6, z], [x - w, y + size * 0.6, z]];
  for (const k of [0, 1, 2, 0, 2, 3]) made.add(stem[k], trunk);
}

/** The shadow of a tree: a flat oval that lies on the slope, a little to the right. */
export function shadow(made, ridge, floor, x, v, size, air, colour) {
  const sides = 6;
  const dim = new Color(colour).multiplyScalar(0.62).lerp(air, ridge.haze);
  const lift = (px, pv) => {
    const [a, b, c] = on(ridge, floor, px, Math.max(0, Math.min(1, pv)));
    return [a, b + 0.015, c + 0.03];
  };
  // How far a step of size is in shares of the way up.
  const rise = (size * 0.3) / Math.max(0.4, ridge.crest(x) - floor);
  const centre = lift(x + size * 0.45, v);
  for (let s = 0; s < sides; s += 1) {
    const [a, b] = [(s / sides) * Math.PI * 2, ((s + 1) / sides) * Math.PI * 2];
    made.add(centre, dim);
    made.add(lift(x + size * (0.45 + Math.cos(a) * 1.05), v + Math.sin(a) * rise), dim);
    made.add(lift(x + size * (0.45 + Math.cos(b) * 1.05), v + Math.sin(b) * rise), dim);
  }
}

/** Short bright strokes on still water, where the sky lies on it. */
export function glints(made, ridge, floor, air, detail) {
  const rnd = random(307);
  const bright = new Color('#f4fdff').lerp(air, ridge.haze);
  for (let i = 0; i < [18, 36, 56][detail.level]; i += 1) {
    const x = (rnd() - 0.5) * WIDE * 1.3;
    const v = 0.1 + rnd() * 0.85;
    const long = 0.2 + rnd() * 0.55;
    const [a, b, c] = on(ridge, floor, x, v);
    const points = [[a, b + 0.01, c + 0.03], [a + long * 0.5, b + 0.028, c + 0.03], [a + long, b + 0.01, c + 0.03], [a + long * 0.5, b - 0.008, c + 0.03]];
    for (const k of [0, 2, 1, 0, 3, 2]) made.add(points[k], bright);
  }
}

/** A clump of reeds: thin leaves that lean apart, and two brown cattails. */
export function reed(made, [x, y, z], size, haze, air, detail) {
  const green = [new Color('#3f8a5c').lerp(air, haze), new Color('#a4d29a').lerp(air, haze)];
  const brown = new Color('#8a5732').lerp(air, haze);
  const blades = [4, 6, 9][detail.level];
  for (let n = 0; n < blades; n += 1) {
    const share = n / (blades - 1) - 0.5;
    const high = size * (1.15 - Math.abs(share) * 0.7);
    made.add([x + share * size * 0.5 - size * 0.05, y, z + (n % 2) * 0.01], green[0]);
    made.add([x + share * size * 0.5 + size * 0.05, y, z + (n % 2) * 0.01], green[0]);
    made.add([x + share * size * 1.15, y + high, z + (n % 2) * 0.01], green[n % 3 ? 1 : 0]);
  }
  for (const [dx, high] of [[-0.12, 1.25], [0.16, 1.02]]) {
    const [cx, top, w] = [x + dx * size, y + high * size, size * 0.055];
    const points = [[cx - size * 0.012, y, z + 0.02], [cx + size * 0.012, y, z + 0.02], [cx + size * 0.012, top, z + 0.02], [cx - size * 0.012, top, z + 0.02]];
    for (const k of [0, 1, 2, 0, 2, 3]) made.add(points[k], green[0]);
    const head = [[cx - w, top - size * 0.34, z + 0.03], [cx + w, top - size * 0.34, z + 0.03], [cx + w, top, z + 0.03], [cx - w, top, z + 0.03], [cx, top + size * 0.1, z + 0.03]];
    for (const k of [0, 1, 2, 0, 2, 3, 3, 2, 4]) made.add(head[k], brown);
  }
}

/**
 * A crown seen from far: a rim of points round a light spot up and to the left,
 * dark below. Seven triangles, so that a whole wood of them costs little.
 */
export function crown(made, [x, y, z], size, [dark, light], haze, air) {
  const colour = (share) => dark.clone().lerp(light, Math.max(0, Math.min(1, share))).lerp(air, haze);
  const middle = [x - size * 0.2, y + size * 1.05, z + size * 0.5];
  const sides = 7;
  const rim = Array.from({ length: sides }, (_, i) => {
    const turn = (i / sides) * Math.PI * 2 + x * 3;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const out = size * (i % 2 ? 0.86 : 1);
    return { point: [x + c * out * 0.9, y + size * 0.75 + s * out, z], shade: colour(0.4 + s * 0.45 - c * 0.3) };
  });
  const top = colour(1);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % sides];
    made.add(middle, top);
    made.add(a.point, a.shade);
    made.add(b.point, b.shade);
  });
}

/** A pointed tree: three skirts, each light on the left and dark on the right. */
export function pine(made, [x, y, z], size, [dark, light], haze, air) {
  const left = light.clone().lerp(air, haze);
  const right = dark.clone().lerp(air, haze);
  [[0, 0.62], [0.55, 0.5], [1.05, 0.36]].forEach(([up, wide], i) => {
    const [low, top, front] = [y + up * size, y + (up + 1) * size, z + i * 0.012];
    made.add([x - wide * size, low, front], left);
    made.add([x, low - size * 0.04, front + 0.01], left);
    made.add([x, top, front], left);
    made.add([x, low - size * 0.04, front + 0.01], right);
    made.add([x + wide * size, low, front], right);
    made.add([x, top, front], right);
  });
}

/** A light in the dark: a warm spot with a soft glow round it, on whatever colour the ridge has there. */
export function lamp(made, [x, y, z], size, ground, haze, air) {
  const warm = new Color('#ffd27a').lerp(air, haze * 0.4);
  const bright = new Color('#fff4cf');
  const edge = ground.clone().lerp(air, haze);
  const sides = 8;
  const at = (i, r) => {
    const turn = (i / sides) * Math.PI * 2;
    return [x + Math.cos(turn) * r, y + Math.sin(turn) * r, z + 0.05];
  };
  for (let i = 0; i < sides; i += 1) {
    made.add([x, y, z + 0.07], warm);
    made.add(at(i, size * 3.2), edge);
    made.add(at(i + 1, size * 3.2), edge);
    made.add([x, y, z + 0.09], bright);
    made.add(at(i, size), warm);
    made.add(at(i + 1, size), warm);
  }
}

const PARTY = ['#ff5f6d', '#ffd23e', '#44b9ea', '#8ed25a', '#f787c0'];

/** A striped party tent with a pointed roof and a little flag. */
export function tent(made, [x, y, z], size, index, haze, air) {
  const stripes = [new Color(PARTY[index % PARTY.length]).lerp(air, haze), new Color('#fff2e6').lerp(air, haze)];
  const dim = stripes.map((c) => c.clone().multiplyScalar(0.72));
  const [eave, top] = [y + size * 0.62, y + size * 1.35];
  for (let i = 0; i < 6; i += 1) {
    const [a, b] = [x + size * (i / 3 - 1), x + size * ((i + 1) / 3 - 1)];
    // The right side turns away from the light.
    const colour = (i < 4 ? stripes : dim)[i % 2];
    for (const point of [[a, y, z], [b, y, z], [b, eave, z], [a, y, z], [b, eave, z], [a, eave, z]]) made.add(point, colour);
    for (const point of [[a * 1.12 - x * 0.12, eave, z + 0.02], [b * 1.12 - x * 0.12, eave, z + 0.02], [x, top, z + 0.02]]) made.add(point, colour);
  }
  const door = new Color('#ffd46a').lerp(air, haze * 0.5);
  for (const point of [[x - size * 0.22, y, z + 0.03], [x + size * 0.22, y, z + 0.03], [x, eave * 0.9 + y * 0.1, z + 0.03]]) made.add(point, door);
  for (const point of [[x, top - 0.02, z + 0.03], [x + size * 0.34, top + size * 0.1, z + 0.03], [x, top + size * 0.24, z + 0.03]]) made.add(point, stripes[0]);
}

/** A string that hangs between two posts, with flags and here and there a lantern. */
export function garland(made, from, to, haze, air) {
  const wood = new Color('#5a3c48').lerp(air, haze);
  const high = 0.85;
  for (const [x, y, z] of [from, to]) {
    for (const point of [[x - 0.025, y, z], [x + 0.025, y, z], [x + 0.025, y + high, z], [x - 0.025, y, z], [x + 0.025, y + high, z], [x - 0.025, y + high, z]]) {
      made.add(point, wood);
    }
  }
  const count = Math.max(4, Math.round(Math.abs(to[0] - from[0]) / 0.3));
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + high - Math.sin(t * Math.PI) * 0.28, from[2] + (to[2] - from[2]) * t + 0.02];
  for (let i = 0; i < count; i += 1) {
    const [a, b] = [at(i / count), at((i + 1) / count)];
    for (const point of [a, b, [b[0], b[1] + 0.025, b[2]], a, [b[0], b[1] + 0.025, b[2]], [a[0], a[1] + 0.025, a[2]]]) made.add(point, wood);
    const colour = new Color(PARTY[i % PARTY.length]).lerp(air, haze);
    const [mx, my, mz] = at((i + 0.5) / count);
    // A flag, or a round lantern every fourth time.
    if (i % 4 === 2) {
      for (const point of [[mx - 0.09, my - 0.11, mz], [mx, my - 0.22, mz], [mx + 0.09, my - 0.11, mz], [mx - 0.09, my - 0.11, mz], [mx + 0.09, my - 0.11, mz], [mx, my, mz]]) {
        made.add(point, colour);
      }
    } else {
      for (const point of [[mx - 0.085, my, mz], [mx, my - 0.19, mz], [mx + 0.085, my, mz]]) made.add(point, colour);
    }
  }
}
