/**
 * @file Shapes that every place is made of, on top of `engine/geo.js`: slabs cut
 * from an outline, soft outlines, and numbers that are the same on every visit.
 * Every shape has the attributes of geo.js, so that `merge` can glue them.
 */

import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Euler, ExtrudeGeometry, Matrix4, Shape, ShapeUtils,
  Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, cyl, paint } from '../engine/geo.js';

/** Numbers that are the same on every visit, from 0 up to 1. */
export function random(seed) {
  let a = Math.floor(seed * 7919 + 13) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number between two, from a generator of `random`. */
export const between = (rnd, low, high) => low + (high - low) * rnd();

/** A colour a part of the way from one to another. */
export const blend = (from, to, k) => new Color(from).lerp(new Color(to), k);

/**
 * A closed outline in x and y, cut out of a plate from `z0` to `z1`, with its
 * edges rounded off by `bevel`.
 * @param {[number, number][]} points
 * @param {{ z0: number, z1: number, bevel?: number, detail: import('../engine/geo.js').Detail }} how
 */
export function plate(points, { z0, z1, bevel = 0, detail }, spec) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const rounded = bevel > 0 && detail.level > 0;
  const geometry = new ExtrudeGeometry(shape, {
    depth: rounded ? z1 - z0 - bevel * 2 : z1 - z0,
    bevelEnabled: rounded,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: detail.level,
    curveSegments: 1,
  });
  geometry.deleteAttribute('uv');
  geometry.translate(0, 0, rounded ? z0 + bevel : z0);
  return paint(geometry, spec);
}

/** The outline of a rectangle with round corners, anticlockwise. */
export function roundRect(x0, y0, x1, y1, radius, detail) {
  const r = Math.min(radius, (x1 - x0) / 2, (y1 - y0) / 2);
  const steps = 1 + detail.level * 2;
  /** @type {[number, number][]} */
  const points = [];
  const corner = (cx, cy, from) => {
    for (let i = 0; i <= steps; i += 1) {
      const at = from + (i / steps) * (Math.PI / 2);
      points.push([cx + Math.cos(at) * r, cy + Math.sin(at) * r]);
    }
  };
  corner(x1 - r, y0 + r, -Math.PI / 2);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, Math.PI / 2);
  corner(x0 + r, y0 + r, Math.PI);
  return points;
}

/** Points along a smooth line through the given ones. @param {[number, number][]} knots */
export function smoothLine(knots, count) {
  const curve = new CatmullRomCurve3(knots.map(([x, y]) => new Vector3(x, y, 0)), false, 'centripetal');
  return curve.getPoints(count).map((p) => /** @type {[number, number]} */ ([p.x, p.y]));
}

/** Balls of radius 1, made once: welding the corners of each anew took most of the time of a hill. */
const balls = new Map();
const turning = new Matrix4();
const angles = new Euler();

/** A ball, squashed any way. @param {number|number[]} r */
export function ball(c, r, spec, detail, size = 'small', rot = null) {
  const [a, b, d] = typeof r === 'number' ? [r, r, r] : r;
  const seg = detail[size];
  const key = `${seg}|${JSON.stringify(spec)}`;
  let unit = balls.get(key);
  // A plain geometry: to clone a sphere, Three.js first builds another sphere.
  if (!unit) balls.set(key, unit = new BufferGeometry().copy(blob({ r: [1, 1, 1], seg }, spec)));
  const geometry = unit.clone().scale(a, b, d);
  if (rot) geometry.applyMatrix4(turning.makeRotationFromEuler(angles.set(...rot)));
  return geometry.translate(c[0], c[1], c[2]);
}

/** A stick from one point to another: stems, posts, twigs. */
export function stick(from, to, radius, spec, detail, top = radius) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const length = Math.hypot(dx, dy, dz);
  const geometry = cyl({ c: [0, length / 2, 0], r: radius, top, len: length, sides: Math.max(3, detail.sides >> 1) }, spec);
  // Tipped out of the upright plane first, then turned within it: right for every way it can point.
  geometry.rotateX(Math.atan2(dz, Math.hypot(dx, dy)));
  geometry.rotateZ(Math.atan2(-dx, dy));
  geometry.translate(...from);
  return geometry;
}

/** A blade of grass: a thin curved point, facing the child. */
export function blade([x, y, z], height, lean, spec, detail) {
  const width = 0.028;
  const geometry = new BufferGeometry();
  const at = [x - width, y, z, x + width, y, z, x + lean * 0.45 + width * 0.6, y + height * 0.6, z,
    x + lean, y + height, z, x + lean * 0.45 - width * 0.6, y + height * 0.6, z];
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  geometry.setIndex(detail.level ? [0, 1, 2, 0, 2, 4, 4, 2, 3] : [0, 1, 3]);
  return paint(geometry, spec);
}

/** A strip along rows of points, each row with its own colours. All look to `normal`. */
export function ribbon(rows, normal, z) {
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

/** A list of flat coloured triangles whose corners are written anew when they move. */
export function sheet() {
  /** @type {{ local: number[][], colour: Color, start: number, faces: number[][] }[]} */
  const pieces = [];
  let count = 0;
  return {
    /** A flat polygon, given in any coordinates that `write` turns into the world. */
    add(outline, colour) {
      const faces = ShapeUtils.triangulateShape(outline.map(([x, y]) => new Vector2(x, y)), []);
      const piece = { local: outline, colour: new Color(colour), start: count, faces };
      count += outline.length;
      pieces.push(piece);
      return piece;
    },
    pieces,
    build() {
      const geometry = new BufferGeometry();
      const colours = new Float32Array(count * 3);
      const index = [];
      for (const { local, colour, start, faces } of pieces) {
        local.forEach((_, i) => colours.set([colour.r, colour.g, colour.b], (start + i) * 3));
        for (const face of faces) index.push(...face.map((i) => i + start));
      }
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
      geometry.setAttribute('color', new BufferAttribute(colours, 3));
      geometry.setIndex(index);
      return geometry;
    },
  };
}

/** Puts the corners of a piece of a sheet where `place` says. */
export function write(array, piece, place) {
  piece.local.forEach(([x, y], i) => array.set(place(x, y), (piece.start + i) * 3));
}

/** Glues shapes without working out where an ink line would grow: far quicker, for what gets none. */
export function glue(parts) {
  const list = parts.map((g) => (g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()])));
  const merged = mergeGeometries(list, false);
  for (const part of list) part.dispose();
  return merged;
}

/** A wall with the light on its left and shade on its right. */
export const sunlit = (lit, shade, middle, wide) => {
  const [a, b, mixed] = [new Color(lit), new Color(shade), new Color()];
  return (x, y, z, nx, ny, nz, out) => out.copy(a).lerp(mixed.copy(b), Math.max(0, Math.min(1, (x - middle) / wide + 0.5 + nx * 0.3)));
};
