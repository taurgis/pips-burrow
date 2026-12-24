/**
 * @file What grows behind one side of the hill in a place with `relief`, one
 * kind of plant for each place (`shrub` in its recipe): the meadow's bush in
 * blossom, the garden's berry hedge on stakes, the ferns of the wood, the
 * cattails of the stream, the rose hips of autumn, the foxgloves of the evening
 * and the roses of the party. Each has its own light and shade (`lit`).
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { between, blend, random } from './shapes.js';

/**
 * Where the clumps of the meadow's bush are: how far out, how high above the
 * grass, how big. From the back to the front.
 */
const CLUMPS = [
  [0.25, 2.18, 0.36], [0.7, 2.14, 0.3],
  [-0.1, 1.72, 0.4], [0.5, 1.74, 0.45], [1.08, 1.62, 0.36],
  [-0.2, 1.14, 0.42], [0.4, 1.2, 0.44], [1.0, 1.08, 0.46], [1.5, 0.95, 0.34],
  [0.05, 0.56, 0.46], [0.68, 0.6, 0.44], [1.32, 0.5, 0.45], [1.78, 0.34, 0.3],
];

/**
 * A round clump of leaves seen from the front: a rim of points, and normals that
 * go round, so that each catches the light by itself.
 */
function tuftOfLeaves([cx, cy, cz], r, colourOf, points, turn, [inner, outer] = [0.9, 1.08]) {
  const position = [cx - r * 0.12, cy + r * 0.12, cz + r * 0.3];
  const normal = [0, 0, 1];
  const colour = [];
  const paintOf = (nx, ny) => {
    const { r: red, g, b } = colourOf(cy + ny * r, -nx * 0.3 + ny * 0.55);
    colour.push(red, g, b);
  };
  paintOf(-0.2, 0.35);
  for (let i = 0; i < points; i += 1) {
    const at = (i / points) * Math.PI * 2 + turn;
    const out = i % 2 ? inner : outer;
    const [c, q] = [Math.cos(at), Math.sin(at)];
    position.push(cx + c * r * out, cy + q * r * out * 0.9, cz);
    normal.push(c * 0.75, q * 0.75, 0.66);
    paintOf(c, q);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(Array.from({ length: points }, (_, i) => [0, 1 + i, 1 + ((i + 1) % points)]).flat());
  return geometry;
}

/** Small clumps in the rows of a clipped berry hedge: the garden's. */
const HEDGE = [
  ...[-0.15, 0.25, 0.65, 1.05, 1.45].map((out, i) => [out, 1.78 + (i % 2) * 0.1, 0.26]),
  ...[-0.25, 0.1, 0.45, 0.82, 1.18, 1.55].map((out, i) => [out, 1.34 + (i % 2) * 0.09, 0.27]),
  ...[-0.15, 0.22, 0.6, 0.97, 1.34, 1.72].map((out, i) => [out, 0.86 + (i % 2) * 0.09, 0.28]),
  ...[-0.2, 0.18, 0.57, 0.94, 1.3, 1.68].map((out, i) => [out, 0.36 + (i % 2) * 0.08, 0.29]),
];

/** The clumps of leaves of each leafy kind, and what is in them. */
const LEAFY = {
  flowers: {
    clumps: CLUMPS, rim: [0.9, 1.08], points: [8, 12, 16],
    dots: [[0.15, 1.98], [0.95, 1.4], [0.35, 0.9], [1.45, 0.72], [1.05, 1.9], [0.7, 0.35]],
  },
  berries: {
    clumps: HEDGE, leaves: [3, 6, 7], stakes: [0.05, 0.8, 1.55],
    dots: [[0.05, 1.55], [0.5, 1.12], [0.9, 1.55], [1.3, 1.1], [0.3, 0.62], [1.1, 0.66], [1.6, 0.6], [0.75, 0.2], [0.1, 1.05], [1.45, 1.62]],
  },
  hips: {
    clumps: CLUMPS, rim: [0.8, 1.14], points: [5, 10, 14], every: 3,
    dots: [[0.2, 1.95], [0.8, 1.75], [0.05, 1.4], [1.2, 1.45], [0.55, 1.05], [1.55, 0.9], [0.2, 0.6], [1.0, 0.55], [1.75, 0.45], [0.7, 2.25]],
  },
  roses: {
    clumps: CLUMPS, rim: [0.92, 1.06], points: [8, 12, 16],
    dots: [[0.2, 2.0], [0.95, 1.55], [0.3, 1.2], [1.45, 0.95], [0.7, 0.65], [0.1, 0.45], [1.35, 0.35], [0.65, 1.8]],
  },
};

/** A sprig of pointed leaves round a middle, `count` of them, each two triangles. */
function sprig([cx, cy, cz], r, colourOf, count, turn) {
  const position = [];
  const normal = [];
  const colour = [];
  for (let i = 0; i < count; i += 1) {
    const at = (i / count) * Math.PI * 2 + turn;
    const [c, q] = [Math.cos(at), Math.sin(at)];
    // Along the leaf and across it, from the middle.
    for (const [along, aside] of [[0, 0], [0.7, -0.46], [1.4, 0], [0.7, 0.46]]) {
      const [x, y] = [(c * along - q * aside) * r, (q * along + c * aside) * r];
      position.push(cx + x, cy + y, cz + (i % 2) * 0.01);
      normal.push(c * 0.45, q * 0.45, 0.77);
      // Dark at the stalk, light at the tip, and every other leaf a little darker.
      const { r: red, g, b } = colourOf(cy + y - (along ? 0 : 0.25) - (i % 2) * 0.2, -c * 0.3 + q * 0.55);
      colour.push(red, g, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(Array.from({ length: count }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
  return geometry;
}

/** A wooden stake that holds a hedge up: a flat post with a point. */
function stake(x, lawn, high, { r, g, b }) {
  const [w, z] = [0.045, -1.62];
  const position = [x - w, lawn, z, x + w, lawn, z, x + w, lawn + high, z, x - w, lawn + high, z, x, lawn + high + 0.09, z];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: 5 }, () => [r, g, b]).flat()), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(5), 1));
  geometry.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
  return geometry;
}

/** A bunch of three red berries. */
const berries = (x, y, detail, colour) => [[0, 0], [0.085, -0.02], [0.04, -0.09]].slice(0, detail.level > 1 ? 3 : 2)
  .map(([dx, dy]) => tuftOfLeaves([x + dx, y + dy, -1.43], 0.052, () => colour, detail.level > 1 ? 6 : 4, 0.8, [1, 1]));

/**
 * Clumps of leaves over one another, dark underneath, with a few blossoms or
 * berries.
 */
function leafy(name, { way, edge, lawn, detail, colourOf, dark, petal }) {
  const rnd = random(83);
  const kind = LEAFY[name];
  // Battery saver takes every second or third clump, a size bigger.
  const list = detail.level ? kind.clumps : kind.clumps.filter((_, i) => i % (kind.every ?? 2) === 0);
  const parts = list.map(([out, up, r], i) => {
    /** @type {[number, number, number]} */
    const at = [way * (edge + out + between(rnd, -0.07, 0.07)), lawn + up + between(rnd, -0.07, 0.07), -1.95 + (i / list.length) * 0.4];
    const size = r * (detail.level ? 1.2 : 1.55);
    return kind.leaves ? sprig(at, size * 0.85, colourOf, kind.leaves[detail.level], rnd() * 6)
      : tuftOfLeaves(at, size, colourOf, kind.points[detail.level], rnd() * 6, kind.rim);
  });
  // Dark leaves close the gaps of a hedge.
  if (kind.leaves && detail.level) {
    for (const [out, up] of [[0.3, 0.55], [1.1, 0.55], [0.3, 1.25], [1.1, 1.25]]) {
      parts.unshift(tuftOfLeaves([way * (edge + out), lawn + up, -2], 0.55, () => dark, 6, 0.5, [1, 1]));
    }
  }
  // Battery saver keeps to the leaves.
  if (kind.stakes && detail.level) {
    const wood = new Color('#b98a58');
    parts.push(...kind.stakes.map((out) => stake(way * (edge + out), lawn, 2.3, wood)));
  }
  if (detail.level && name === 'berries') {
    const red = new Color('#d8392c');
    for (const [out, up] of kind.dots) parts.push(...berries(way * (edge + out), lawn + up, detail, red));
  } else if (detail.level && name === 'hips') {
    const [red, shine] = [new Color('#d8321f'), new Color('#ff8a5a')];
    for (const [out, up] of kind.dots) {
      const [x, y] = [way * (edge + out), lawn + up];
      parts.push(tuftOfLeaves([x, y, -1.45], 0.085, () => red, 8, 0.4, [1, 1]), tuftOfLeaves([x - 0.025, y + 0.025, -1.43], 0.028, () => shine, 6, 0, [1, 1]));
    }
  } else if (detail.level && name === 'roses') {
    const [rim, middle, heart] = [new Color('#ff8fae'), new Color('#e8486e'), new Color('#b82a52')];
    for (const [out, up] of kind.dots) {
      const [x, y] = [way * (edge + out), lawn + up];
      parts.push(tuftOfLeaves([x, y, -1.45], 0.135, () => rim, 10, out * 3, [0.84, 1.1]),
        tuftOfLeaves([x + 0.01, y, -1.43], 0.08, () => middle, 8, out, [0.8, 1.1]), tuftOfLeaves([x, y + 0.01, -1.41], 0.034, () => heart, 6, 0, [1, 1]));
    }
  } else if (detail.level) {
    const [white, heart] = [new Color(petal.light), new Color('#ffc93d')];
    for (const [out, up] of kind.dots) {
      const [x, y] = [way * (edge + out), lawn + up];
      parts.push(tuftOfLeaves([x, y, -1.45], 0.082, () => white, 10, out * 3, [0.68, 1.18]),
        tuftOfLeaves([x, y, -1.42], 0.032, () => heart, 6, 0));
    }
  }
  return parts;
}

/**
 * The ferns of the wood: fronds as [how far out its foot is, how long it is, how
 * far it leans out at the foot, how much further at its tip]. From the back.
 */
const FRONDS = [
  [0.1, 2.5, -0.05, 0.6], [0.55, 2.35, 0.2, 0.8], [0.3, 1.9, -0.35, 0.3], [0.9, 2.05, 0.35, 1.1],
  [0.2, 1.7, 0.4, 1], [1.25, 1.6, 0.15, 1.2], [0.6, 1.45, -0.3, -0.7], [1.0, 1.4, 0.75, 1.1], [0.35, 1.0, 0.9, 1],
];

/** One frond: a rib that bends over, with leaflets in pairs that get small towards its tip. */
function frond([x, y, z], long, lean, bend, way, [pairs, broad, rib], colourOf) {
  const position = [];
  const colour = [];
  const triangle = (points, { r, g, b }) => {
    for (const [px, py, pz] of points) position.push(px, py, pz);
    colour.push(r, g, b, r, g, b, r, g, b);
  };
  let [cx, cy] = [x, y];
  for (let i = 0; i <= pairs; i += 1) {
    const t = i / pairs;
    const angle = lean + bend * t * t;
    const [ax, ay] = [way * Math.sin(angle), Math.cos(angle)];
    const step = long / (pairs + 1);
    const [nx, ny] = [cx + ax * step, cy + ay * step];
    const half = 0.035 * (1 - t) + 0.008;
    if (rib) triangle([[cx - ay * half, cy + ax * half, z], [cx + ay * half, cy - ax * half, z], [nx, ny, z]], colourOf(ny, -0.2));
    const leaf = (long * 0.2 * (1 - t * 0.75) + 0.05) * broad;
    for (const side of [-1, 1]) {
      // Square to the rib, and a little towards its tip.
      const [lx, ly] = [-ay * side * 0.85 + ax * 0.55, ax * side * 0.85 + ay * 0.55];
      triangle([[nx - ax * step * 0.55, ny - ay * step * 0.55, z + 0.004], [nx + lx * leaf, ny + ly * leaf, z + 0.006 * side], [nx + ax * step * 0.35, ny + ay * step * 0.35, z + 0.004]],
        colourOf(ny + ly * leaf, -lx * 0.5 + ly * 0.45));
    }
    [cx, cy] = [nx, ny];
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex([...Array(position.length / 3).keys()]);
  return geometry;
}

function ferns({ way, edge, lawn, detail, colourOf }) {
  // Battery saver keeps three broad fronds without a rib.
  const how = [[4, 1.35, false], [8, 1, true], [11, 1, true]][detail.level];
  return FRONDS.filter((_, i) => detail.level || [0, 1, 3].includes(i)).map(([out, long, lean, bend], i) => (
    frond([way * (edge + out), lawn - 0.05, -1.9 + i * 0.045], long * 1.05, lean, bend, way, how, colourOf)));
}

/**
 * The cattails of the stream: each clump as [how far out, how tall]. Long leaves
 * that bend apart, and stalks with brown heads over them.
 */
const CLUMPS_OF_REED = [[0.15, 2.4], [0.75, 2.15], [0.4, 1.6], [1.3, 1.7], [0.95, 1.25]];

/** One clump of reeds at `x`: leaves, and one cattail. */
function reeds(x, lawn, z, tall, [leaves, rows], colourOf) {
  const position = [];
  const colour = [];
  const triangle = (points, { r, g, b }) => {
    for (const [px, py] of points) position.push(px, py, z);
    colour.push(r, g, b, r, g, b, r, g, b);
  };
  for (let n = 0; n < leaves; n += 1) {
    const share = n / (leaves - 1) - 0.5;
    const high = tall * (0.95 - Math.abs(share) * 0.55);
    // A leaf rises and then bends over to its side.
    const point = (t) => [x + share * 0.35 + share * 1.5 * high * 0.5 * t * t, lawn + high * (t - t * t * t * Math.abs(share) * 0.35)];
    for (let k = 0; k < rows; k += 1) {
      const [a, b] = [point(k / rows), point((k + 1) / rows)];
      const [w, v] = [0.06 * (1 - k / rows), 0.06 * (1 - (k + 1) / rows)];
      const shade = colourOf(b[1], -share * 0.9 + (n % 2 ? 0.25 : -0.05));
      triangle([[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + v, b[1]]], shade);
      if (v > 0) triangle([[a[0] - w, a[1]], [b[0] + v, b[1]], [b[0] - v, b[1]]], shade);
    }
  }
  const top = lawn + tall;
  triangle([[x - 0.022, lawn], [x + 0.022, lawn], [x + 0.012, top + 0.16]], colourOf(top, 0.1));
  const brown = [new Color('#a9713f'), new Color('#6b3f22')];
  const [w, low] = [0.085, top - 0.45];
  // Light on the left half, dark on the right.
  triangle([[x - w, low], [x, low - 0.06], [x, top + 0.05]], brown[0]);
  triangle([[x - w, low], [x, top + 0.05], [x - w, top - 0.04]], brown[0]);
  triangle([[x, low - 0.06], [x + w, low], [x + w, top - 0.04]], brown[1]);
  triangle([[x, low - 0.06], [x + w, top - 0.04], [x, top + 0.05]], brown[1]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex([...Array(position.length / 3).keys()]);
  return geometry;
}

function cattails({ way, edge, lawn, detail, colourOf }) {
  const how = [[3, 2], [6, 3], [8, 4]][detail.level];
  return CLUMPS_OF_REED.filter((_, i) => detail.level || i % 2 === 0).map(([out, tall], i) => (
    reeds(way * (edge + out), lawn - 0.05, -1.9 + i * 0.07, tall, how, colourOf)));
}

/** The foxgloves of the evening, as [how far out, how tall]. */
const SPIKES = [[0.2, 2.55], [0.75, 2.2], [0.45, 1.65], [1.25, 1.75], [1.0, 1.2]];

/** A foxglove: a stalk with bells down one side and the other, small at the top, and leaves at its foot. */
function foxglove(x, lawn, z, tall, [bells, sides, open], colourOf) {
  const bell = [new Color('#e9a8d8'), new Color('#b4609c')];
  const position = [];
  const colour = [];
  const triangle = (points, { r, g, b }, front = 0) => {
    for (const [px, py] of points) position.push(px, py, z + front);
    colour.push(r, g, b, r, g, b, r, g, b);
  };
  triangle([[x - 0.028, lawn], [x + 0.028, lawn], [x, lawn + tall]], colourOf(lawn + tall * 0.6, 0));
  for (const [lean, long] of [[-0.55, 0.85], [0.6, 0.75], [-0.15, 1], [0.25, 0.9]].slice(0, sides)) {
    const [tx, ty] = [x + lean * long * 0.8, lawn + long * (0.75 - Math.abs(lean) * 0.4)];
    triangle([[x, lawn], [tx - 0.13 * Math.sign(lean), ty * 0.75 + lawn * 0.25], [tx, ty]], colourOf(ty, -lean), 0.01);
    triangle([[x, lawn], [tx, ty], [tx + 0.13 * Math.sign(lean), ty * 0.65 + lawn * 0.35]], colourOf(ty - 0.4, -lean), 0.01);
  }
  const mouth = new Color('#ffdcf2');
  for (let i = 0; i < bells; i += 1) {
    const t = i / (bells - 1);
    const side = i % 2 ? 1 : -1;
    const size = 0.19 * (1 - t * 0.6);
    const [bx, by] = [x + side * size * 0.4, lawn + tall * (0.4 + t * 0.57)];
    const tone = bell[side > 0 ? 1 : 0];
    // A bell that hangs from the stalk: round on top, wide and pale at its mouth.
    const [top, a, b, c, d] = [[x, by + size * 0.75], [bx - size * 0.45, by + size * 0.2], [bx - size * 0.6, by - size * 0.65],
      [bx + size * 0.6, by - size * 0.65], [bx + size * 0.45, by + size * 0.2]];
    const front = 0.02 + (i % 3) * 0.002;
    triangle([top, a, d], tone, front);
    triangle([a, b, c], tone, front);
    triangle([a, c, d], tone, front);
    if (open) triangle([b, [bx, by - size * 0.95], c], mouth, front);
  }
  // Buds at the very top.
  triangle([[x - 0.05, lawn + tall * 0.98], [x + 0.05, lawn + tall * 0.98], [x, lawn + tall + 0.17]], bell[1], 0.02);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex([...Array(position.length / 3).keys()]);
  return geometry;
}

function foxgloves({ way, edge, lawn, detail, colourOf }) {
  const how = [[3, 1, false], [9, 4, true], [12, 4, true]][detail.level];
  return SPIKES.filter((_, i) => detail.level || i < 2).map(([out, tall], i) => (
    foxglove(way * (edge + out), lawn - 0.05, -1.9 + i * 0.07, tall, how, colourOf)));
}

/** The plant of a place behind one side of the hill, where `hump` would stand (`look.shrub`). */
export function bush(shape, look, lawn, detail) {
  const way = look.hump;
  const edge = way > 0 ? shape.knots[0][0] : -shape.knots[shape.knots.length - 1][0];
  const { grass, petal } = look.colours;
  const dark = blend(grass.mound, '#0f2e22', 0.68);
  const light = blend(grass.lip, grass.mound, 0.25);
  const mixed = new Color();
  const colourOf = (y, facing) => mixed.copy(dark).lerp(light, Math.max(0, Math.min(1, (y - lawn) / 2.5 * 0.75 + facing * 0.75 - 0.02)));
  const how = { way, edge, lawn, detail, colourOf, dark, petal };
  const name = look.shrub ?? 'flowers';
  const own = { ferns, reeds: cattails, foxgloves }[name];
  const parts = own ? own(how) : leafy(name, how);
  for (const part of parts) part.userData.lit = true;
  return parts;
}
