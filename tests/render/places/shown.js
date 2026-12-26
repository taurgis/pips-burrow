/**
 * How light a figure is seen from the front, without a screen: its shapes drawn point by point, the
 * nearest one kept, in the light of engine/lights.js with the toon steps of engine/materials.js and
 * the colour curve of engine/tone.js. Checked against pictures of the game: within a few hundredths.
 */
import { Color, Vector3 } from 'three';

const SUN = new Color('#fff0d2').multiplyScalar(2.35);
const SKY = new Color('#fff7df');
const GROUND = new Color('#7d70a8');
const FROM = new Vector3(-5, 8, 12).normalize();
const SIZE = 96;

export const luminance = ({ r, g, b }) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The film curve of Three.js and the grade on top of it. */
function curve(r, g, b) {
  const [x, y, z] = [r / 0.6, g / 0.6, b / 0.6];
  const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  const [i, j, k] = [fit(0.59719 * x + 0.35458 * y + 0.04823 * z), fit(0.076 * x + 0.90834 * y + 0.01566 * z),
    fit(0.0284 * x + 0.13383 * y + 0.83777 * z)];
  const film = [1.60475 * i - 0.53108 * j - 0.07367 * k, -0.10208 * i + 1.10813 * j - 0.00605 * k,
    -0.00327 * i - 0.07276 * j + 1.07602 * k].map((v) => Math.max(0, Math.min(1, v)));
  const light = luminance({ r: film[0], g: film[1], b: film[2] });
  const t = smooth(0, 0.26, light);
  const [cr, cg, cb] = film.map((v, n) => {
    const cool = [0.94, 0.96, 1.07][n];
    return Math.max(0, Math.min(1, Math.max(0, light + (v - light) * 1.16) * (cool + (1 - cool) * t)));
  });
  return luminance({ r: cr, g: cg, b: cb });
}

/** How light a point of this colour is that looks the way `normal` does. */
function lit(colour, normal) {
  const facing = normal.dot(FROM);
  const sun = 0.52 * smooth(0.11, 0.21, facing) + 0.48 * smooth(0.53, 0.63, facing);
  const up = 0.5 * normal.y + 0.5;
  const light = (c) => (sun * SUN[c] + (GROUND[c] + (SKY[c] - GROUND[c]) * up) * 1.55) * colour[c] / Math.PI;
  return curve(light('r'), light('g'), light('b'));
}

/** How light a flat part of this colour is that looks at the child, such as a ladder. */
export const faced = (hex) => lit(new Color(hex), new Vector3(0, 0, 1));

/** The middle brightness of all points that are seen of these shapes, which stand on the floor at x 0. */
export function shown(shapes) {
  const depth = new Float32Array(SIZE * SIZE).fill(-Infinity);
  const value = new Float32Array(SIZE * SIZE).fill(-1);
  for (const { attributes: { position, normal, color }, index } of shapes) {
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i += 3) {
      const corners = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
      const at = corners.map((a) => [(position.getX(a) + 0.5) * SIZE, position.getY(a) * SIZE, position.getZ(a)]);
      const [[ax, ay], [bx, by], [cx, cy]] = at;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (area <= 0) continue;
      const way = new Vector3();
      const colour = new Color(0, 0, 0);
      for (const a of corners) {
        way.add(new Vector3(normal.getX(a), normal.getY(a), normal.getZ(a)));
        colour.r += color.getX(a) / 3;
        colour.g += color.getY(a) / 3;
        colour.b += color.getZ(a) / 3;
      }
      const light = lit(colour, way.normalize());
      const [low, high] = [Math.min(ay, by, cy), Math.max(ay, by, cy)];
      const [left, right] = [Math.min(ax, bx, cx), Math.max(ax, bx, cx)];
      for (let y = Math.max(0, Math.floor(low)); y < Math.min(SIZE, Math.ceil(high)); y += 1) {
        for (let x = Math.max(0, Math.floor(left)); x < Math.min(SIZE, Math.ceil(right)); x += 1) {
          const weights = [0, 1, 2].map((k) => {
            const [px, py] = at[(k + 1) % 3];
            const [qx, qy] = at[(k + 2) % 3];
            return ((px - x - 0.5) * (qy - y - 0.5) - (qx - x - 0.5) * (py - y - 0.5)) / area;
          });
          if (weights.some((w) => w < 0)) continue;
          const z = weights[0] * at[0][2] + weights[1] * at[1][2] + weights[2] * at[2][2];
          if (z <= depth[y * SIZE + x]) continue;
          depth[y * SIZE + x] = z;
          value[y * SIZE + x] = light;
        }
      }
    }
  }
  const seen = [...value].filter((v) => v >= 0).sort((a, b) => a - b);
  return seen[seen.length >> 1];
}
