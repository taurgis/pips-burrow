/**
 * @file What gives a place with `relief` its depth close by, painted into the
 * colours of the corners so that it costs no drawing of its own: the rounded
 * edge of the mound, a grass lip that catches the light, shade under every
 * ledge, the shadow of the hill on the grass, and a lawn with clumps in it and
 * flowers close to the camera.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { WALL_Z } from './anchors.js';
import { outlineUpTo } from './hill.js';
import { between, blade, random } from './shapes.js';

const EARTH_SHADE = new Color('#2f1a0e');
const SUNNY = new Color('#ffe3ad');
/** Where the light comes from across the face of the mound: from the left and above. */
const [SUN_X, SUN_Y] = [-0.6, 0.8];

/** A strip along rows of points, each row with its own colours. All look to `normal`. */
function ribbon(rows, normal, z) {
  const count = rows[0].points.length;
  const position = [];
  const colour = [];
  for (const { points, colours } of rows) {
    points.forEach(([x, y, depth], i) => {
      position.push(x, y, depth ?? z);
      colour.push(colours[i].r, colours[i].g, colours[i].b);
    });
  }
  const index = [];
  for (let row = 0; row + 1 < rows.length; row += 1) {
    for (let i = 0; i + 1 < count; i += 1) {
      const a = row * count + i;
      const b = a + count;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => normal[i % 3])), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(index);
  return geometry;
}

/** The colour of the cut face at a height, as `hill.js` paints it. */
function faceColours(line, earth) {
  const ys = line.map(([, y]) => y);
  const low = Math.min(...ys);
  const span = Math.max(1e-5, Math.max(...ys) - low);
  const dark = new Color(earth.face).lerp(new Color('#3b2416'), 0.3);
  const light = new Color(earth.face);
  return (y) => dark.clone().lerp(light, Math.max(0, Math.min(1, 0.85 * ((y - low) / span) + 0.075)));
}

/** The way into the mound from point `i` of its outline, which runs right to left over the top. */
function inward(line, i) {
  const [ax, ay] = line[Math.max(0, i - 1)];
  const [bx, by] = line[Math.min(line.length - 1, i + 1)];
  const length = Math.hypot(bx - ax, by - ay) || 1;
  return [-(by - ay) / length, (bx - ax) / length];
}

/** The mound curves away at its edge: bright where it faces the sun, dark on the other side. */
function roundedEdge(line, face, detail) {
  // Every second point is near enough: this is colour on colour.
  const some = line.map((_, i) => i).filter((i) => i % 2 === 0 || i === line.length - 1);
  const depths = detail.level ? [[0.01, 1], [0.2, 0.55], [0.62, 0]] : [[0.01, 1], [0.4, 0]];
  const rows = depths.map(([deep, strength]) => {
    const points = some.map((i) => {
      const [nx, ny] = inward(line, i);
      return [line[i][0] + nx * deep, line[i][1] + ny * deep];
    });
    const colours = some.map((i, n) => {
      const [nx, ny] = inward(line, i);
      const lit = -(nx * SUN_X + ny * SUN_Y);
      const colour = face(points[n][1]);
      return lit > 0 ? colour.lerp(SUNNY, lit * 0.24 * strength) : colour.lerp(EARTH_SHADE, -lit * 0.85 * strength);
    });
    return { points, colours };
  });
  return ribbon(rows, [0, 0, 1], WALL_Z + 0.012);
}

/** The face darkens towards the ground, where less light comes. */
function footOfFace(line, ground, face) {
  const back = [...line].reverse();
  const rows = [[0.38, 0], [0.14, 0.2], [-0.02, 0.45]].map(([up, strength]) => {
    const points = [back, line].map((side) => [outlineUpTo(side, ground + up).at(-1)[0], ground + up]);
    return { points, colours: points.map(([, y]) => face(y).lerp(EARTH_SHADE, strength)) };
  });
  // From the top down, so that the strip looks to the front.
  return ribbon(rows, [0, 0, 1], WALL_Z + 0.014);
}

/** The turf that hangs over the cut: light along the top, darker below, and its shadow on the earth. */
function lip(line, roof, grass, face, detail) {
  const at = line.map((_, i) => i).filter((i) => line[i][1] >= roof + 0.05);
  // The scalloped edge: every third point hangs lower.
  const deep = (i) => 0.19 + (i % 3 === 1 ? 0.1 : 0);
  const row = (depth, z, colourAt, some = at) => {
    const points = some.map((i) => {
      const [nx, ny] = inward(line, i);
      const d = depth(i);
      return [line[i][0] + nx * d, line[i][1] + ny * d + (d ? 0 : 0.03), z];
    });
    return { points, colours: points.map(([, y], n) => colourAt(some[n], y)) };
  };
  // The shadow is soft, and takes every second point.
  const half = at.filter((_, n) => n % 2 === 0 || n === at.length - 1);
  const light = new Color(grass.lip).lerp(new Color('#fbffd0'), 0.5);
  const mid = new Color(grass.lip);
  const low = new Color(grass.mound).lerp(new Color('#24502c'), 0.3);
  // The right side of the hill is away from the sun.
  const side = (colour, i) => {
    const [nx] = inward(line, i);
    return colour.clone().lerp(low, Math.max(0, nx) * 0.55);
  };
  const front = WALL_Z + 0.022;
  const back = WALL_Z + 0.008;
  const turf = [row(() => 0, front, (i) => side(light, i))];
  if (detail.level) turf.push(row(() => 0.085, front, (i) => side(mid, i)));
  turf.push(row(deep, front, (i) => side(low, i)));
  return [
    ribbon(turf, [0, 0, 1], front),
    ribbon([
      row(deep, back, (i, y) => face(y).lerp(EARTH_SHADE, 0.55), half),
      row((i) => deep(i) + 0.17, back, (i, y) => face(y), half),
    ], [0, 0, 1], back),
  ];
}

/** Every ledge throws its shade on the earth below it, a little to the right. */
function ledgeShade(floors, face, detail) {
  return floors.map(([from, to]) => {
    const [x0, x1, y] = [from[0] + 0.07, to[0] + 0.08, from[1]];
    const rows = (detail.level > 1 ? [[0.04, 0.6], [-0.1, 0.42], [-0.3, 0]] : [[0.04, 0.56], [-0.26, 0]]).map(([down, strength], n) => {
      const points = [[x0 + n * 0.04, y + down], [x1 + n * 0.02, y + down]];
      return { points, colours: points.map(([, py]) => face(py).lerp(EARTH_SHADE, strength)) };
    });
    return ribbon(rows, [0, 0, 1], WALL_Z + 0.006);
  });
}

/**
 * What the face of the mound gets, as shapes without an ink line.
 * @param {{ line: [number, number][], shape: any }} hill from `hillParts`
 */
export function hillRelief(layout, look, { line, shape }, detail) {
  const face = faceColours(line, look.colours.earth);
  return [
    roundedEdge(line, face, detail),
    footOfFace(line, layout.lawn, face),
    ...lip(line, shape.roof, look.colours.grass, face, detail),
    ...ledgeShade(layout.floors, face, detail),
  ];
}

/* ------------------------------------------------------------------ lawn */

/** Soft numbers over the ground, the same at the same spot: one value for each corner of a grid. */
function noise(x, z) {
  const at = (i, j) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((t) => t * t * (3 - 2 * t));
  const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
  const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
  return top + (low - top) * v;
}

/** The three colours of a lawn, read from their names once. */
const tones = new Map();
function toned(lawn) {
  let made = tones.get(lawn);
  if (!made) tones.set(lawn, made = { far: new Color(lawn.far), near: new Color(lawn.near), walk: new Color(lawn.walk) });
  return made;
}

/**
 * The colour of the grass at a spot: lighter far off, the worn strip where
 * everybody walks, clumps of darker and lighter grass, and darker close to the camera.
 */
export function lawnColour(lawn, x, z, out = new Color()) {
  const { far, near, walk } = toned(lawn);
  out.copy(near).lerp(far, Math.max(0, Math.min(1, -z / 7)));
  const strip = Math.max(0, 1 - Math.abs(z - 1.25) / 0.8) * Math.max(0, Math.min(1, (6 - Math.abs(x)) / 2));
  out.lerp(walk, strip * 0.85);
  const clump = noise(x * 0.75 + 3, z * 0.9) - 0.5 + (noise(x * 0.31, z * 0.42 + 9) - 0.5) * 0.8;
  out.multiplyScalar(1 + clump * 0.34 * (1 - strip * 0.8));
  return out.multiplyScalar(1 - Math.max(0, Math.min(1, (z - 3.5) / 7)) * 0.12);
}

/** The shadow of the hill on the grass, thrown away from the sun. */
export function footShadow(layout, shape, lawn, detail) {
  const { lawn: ground } = layout;
  const rows = shape.sides[shape.sides.length - 1];
  const middle = (rows.left + rows.right) / 2 + 0.55;
  const wide = (rows.right - rows.left) / 2 + 1.45;
  const sides = [10, 20, 28][detail.level];
  const ring = (share, strength) => {
    const points = Array.from({ length: sides + 1 }, (_, i) => {
      const turn = (i / sides) * Math.PI * 2;
      // It stays short of the strip where everybody walks.
      return [middle + Math.cos(turn) * wide * share, ground + 0.006, -0.3 + Math.sin(turn) * 1.3 * share];
    });
    return { points, colours: points.map(([x, , z]) => lawnColour(lawn, x, z).multiplyScalar(1 - strength)) };
  };
  return ribbon([ring(1, 0), ring(0.72, 0.36), ring(0.05, 0.42)], [0, 1, 0]);
}

/**
 * A small flower as a flat shape, leaning back a little: five petals of three
 * triangles each round a heart. So small, a ball for each petal is not seen.
 */
function daisy([x, y, z], petal, heart) {
  const position = [];
  const colour = [];
  const index = [];
  const corner = (turn, far, lift, spec) => {
    const c = new Color(spec);
    position.push(x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.62, z - Math.sin(turn) * far * 0.4 + lift);
    colour.push(c.r, c.g, c.b);
    return position.length / 3 - 1;
  };
  for (let n = 0; n < 5; n += 1) {
    const turn = (n / 5) * Math.PI * 2 + 0.3;
    const at = [corner(turn, 0.01, 0, petal.dark), corner(turn - 0.52, 0.08, 0, petal.light),
      corner(turn - 0.2, 0.115, 0, petal.light), corner(turn + 0.2, 0.115, 0, petal.light), corner(turn + 0.52, 0.08, 0, petal.light)];
    index.push(at[0], at[1], at[2], at[0], at[2], at[3], at[0], at[3], at[4]);
  }
  const middle = Array.from({ length: 6 }, (_, n) => corner((n / 6) * Math.PI * 2, 0.05, 0.01, heart.light));
  for (let n = 1; n < 5; n += 1) index.push(middle[0], middle[n], middle[n + 1]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  geometry.setIndex(index);
  return geometry;
}

/**
 * Tufts and small flowers close to the camera, where a tall screen shows much
 * grass: the larger on the picture, the nearer. Low, and far in front of the
 * strip where anybody comes (anchors.js).
 */
export function frontYard({ floor, blade: greens, petals, heart }, detail) {
  const rnd = random(977);
  const parts = [];
  const count = [18, 46, 64][detail.level];
  for (let i = 0; i < count; i += 1) {
    const x = -7 + ((i * 5.6) % 14) + between(rnd, -0.5, 0.5);
    // The last third lies behind the hill: it gets small with the distance by itself.
    const z = i < count * 0.66 ? between(rnd, 5.4, 10) : between(rnd, -5.8, -1.8);
    if (i % 3) {
      const blades = detail.level ? 7 : 4;
      for (let n = 0; n < blades; n += 1) {
        const share = n / (blades - 1) - 0.5 + between(rnd, -0.09, 0.09);
        parts.push(blade([x + share * 0.3, floor, z + between(rnd, -0.08, 0.08)], between(rnd, 0.16, 0.42) * (1 - Math.abs(share) * 0.7),
          share * 0.3 + between(rnd, -0.08, 0.08), greens, detail));
      }
    } else {
      const petal = petals[i % petals.length];
      for (let k = 0; k < (detail.level ? 3 : 1); k += 1) {
        const [px, pz, high] = [x + (k - 1) * 0.3 + between(rnd, -0.22, 0.22), z + between(rnd, -0.6, 0.6), between(rnd, 0.09, 0.2)];
        parts.push(blade([px, floor, pz], high, 0.01, greens, detail), daisy([px, floor + high, pz + 0.02], petal, heart));
      }
    }
  }
  return parts;
}
