/**
 * @file What gives the hill of a place with `relief` its depth, painted into the
 * colours of the corners so that it costs no drawing of its own: light from one
 * side, the rounded edge of the mound, a grass lip that hangs over the cut,
 * shade under every ledge and inside every tunnel. `yard.js` does the grass.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { HEADROOM, WALL_Z } from './anchors.js';
import { outlineUpTo, rowsOf } from './hill.js';
import { ribbon, roundRect } from './shapes.js';

const EARTH_SHADE = new Color('#2f1a0e');
const SUNNY = new Color('#ffe3ad');
/** Where the light comes from across the face of the mound: from the left and above. */
const [SUN_X, SUN_Y] = [-0.6, 0.8];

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

/** Pairs of grass points that hang down from the turf, with their shadow on the earth behind them. */
function hanging(at, from, colourOf, face) {
  return at.filter((_, n) => n % 3 === 2).map((i, n) => {
    const [x, y] = from(i);
    const long = [0.17, 0.26, 0.13][n % 3];
    /** A thin point from the turf: `from` to `to` across its root, its tip `lean` aside. */
    const leaf = (left, right, lean, down, z, colour) => ({ points: [[x + left, y + 0.03, z], [x + right, y + 0.03, z], [x + lean, y - down, z]], colour });
    return [
      leaf(-0.01, 0.09, 0.1, long + 0.04, WALL_Z + 0.009, face(y - long).lerp(EARTH_SHADE, 0.55)),
      leaf(-0.06, 0.01, -0.06, long, WALL_Z + 0.024, colourOf(i)),
      leaf(-0.01, 0.05, 0.06, long * 0.65, WALL_Z + 0.025, colourOf(i)),
    ];
  }).map(triangles);
}

/** Loose triangles that look to the front, each in one colour. */
function triangles(list) {
  const position = list.flatMap(({ points }) => points.flat());
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 2 ? 1 : 0))), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(list.flatMap(({ colour }) => [0, 1, 2].flatMap(() => [colour.r, colour.g, colour.b]))), 3));
  geometry.setAttribute('tint', new BufferAttribute(new Float32Array(position.length / 3), 1));
  // Wound so that they look at the camera.
  geometry.setIndex(list.flatMap((_, n) => [n * 3, n * 3 + 2, n * 3 + 1]));
  return geometry;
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
  const tufts = hanging(at, (i) => {
    const [nx, ny] = inward(line, i);
    return [line[i][0] + nx * (deep(i) - 0.03), line[i][1] + ny * (deep(i) - 0.03)];
  }, (i) => side(i % 2 ? mid : low, i), face);
  // Battery saver's hills have no corners to spare for its shadow.
  const shadow = detail.level ? [ribbon([
    row(deep, back, (i, y) => face(y).lerp(EARTH_SHADE, 0.55), half),
    row((i) => deep(i) + 0.17, back, (i, y) => face(y), half),
  ], [0, 0, 1], back)] : [];
  return [...tufts, ribbon(turf, [0, 0, 1], front), ...shadow];
}

/** Every ledge throws its shade on the earth below it, a little to the right. */
function ledgeShade(floors, face, detail) {
  return floors.map(([from, to]) => {
    const [x0, x1, y] = [from[0] + 0.07, to[0] + 0.09, from[1]];
    const rows = (detail.level ? [[0.04, 0.68], [-0.14, 0.48], [-0.44, 0]] : [[0.04, 0.62], [-0.34, 0]]).map(([down, strength], n) => {
      const points = [[x0 + n * 0.05, y + down], [x1 + n * 0.03, y + down]];
      return { points, colours: points.map(([, py]) => face(py).lerp(EARTH_SHADE, strength)) };
    });
    return ribbon(rows, [0, 0, 1], WALL_Z + 0.006);
  });
}

/** Inside every tunnel it is darkest up against the roof and in the corners. */
function tunnelShade(rows, earth, detail) {
  const [deep, deepTop] = [new Color(earth.deep), new Color(earth.deepTop)];
  const corner = deepTop.clone().multiplyScalar(0.55);
  return rows.map(({ floor, left, right }) => {
    // The same outline as the back of the tunnel in hill.js, from its right side over the top to its left.
    const [x0, y0, x1, y1] = [left - 0.24, floor - 0.1, right + 0.24, floor + HEADROOM + 0.02];
    const over = roundRect(x0, y0, x1, y1, 0.44, detail).filter(([, y]) => y > floor + 0.3);
    const edge = [[x1, floor + 0.12], ...over, [x0, floor + 0.12]];
    const outer = { points: edge, colours: edge.map(() => corner) };
    const points = edge.map(([x, y]) => [Math.max(x0 + 0.24, Math.min(x1 - 0.24, x)), Math.min(y, y1 - 0.3)]);
    const inner = { points, colours: points.map(([, y]) => deep.clone().lerp(deepTop, Math.max(0, Math.min(1, (y - floor) / HEADROOM)))) };
    return ribbon([inner, outer], [0, 0, 1], WALL_Z + 0.022);
  });
}

/**
 * Lights the hill from one side: warmer and lighter left of the middle, darker
 * right of it. In a straight line across, so that shapes with few corners match.
 */
function lightFromSide(parts, shape) {
  const low = shape.sides[shape.sides.length - 1];
  const wide = (low.right - low.left) / 2 + 0.6;
  for (const { userData, attributes: { position, color } } of parts) {
    // What has its own light and shade, such as the bush, keeps it.
    if (userData.lit) continue;
    for (let i = 0; i < position.count; i += 1) {
      const k = (position.getX(i) - shape.middle) / wide;
      color.setXYZ(i, color.getX(i) * (1 - 0.2 * k), color.getY(i) * (1 - 0.23 * k), color.getZ(i) * (1 - 0.26 * k));
    }
  }
}

/**
 * The depth of the hill: what it lies in the colours of its shapes, and the
 * shapes that it gets besides, without an ink line. Before the hill is glued.
 * @param {{ parts: any[], small: any[], line: [number, number][], shape: any }} hill from `hillParts`
 */
export function hillRelief(layout, look, { parts, small, line, shape }, detail) {
  const face = faceColours(line, look.colours.earth);
  const more = [
    roundedEdge(line, face, detail),
    footOfFace(line, layout.lawn, face),
    ...lip(line, shape.roof, look.colours.grass, face, detail),
    ...ledgeShade(layout.floors, face, detail),
    // Battery saver's hills have no corners to spare for it.
    ...(detail.level ? tunnelShade(rowsOf(layout), look.colours.earth, detail) : []),
  ];
  lightFromSide([...parts, ...small, ...more], shape);
  return more;
}
