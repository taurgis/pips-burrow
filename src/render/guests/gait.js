/**
 * @file Walking on feet that stay where they stand. A walk is a way over the
 * ground with a time, and each foot is set down at points of that way. Between
 * two such points it lifts and swings; while it is down it does not move in the
 * world, however the body turns over it. So nobody slides like a statue
 * (docs/design.md section 7).
 */

import { Vector3 } from 'three';
import { clamp, ease, mix } from './tween.js';

/** @typedef {{ x: number, z: number, turn: number }} Place where it stands and faces (turn 0: +z) */
/**
 * A walk from time `from` to `to`: through `way`, a list of places. A foot's share
 * of ground is also used up by turning, `perRadian` of it for each radian.
 * @typedef {{ from: number, to: number, way: Place[] }} Walk
 */
/** @typedef {{ at: number[], phase: number }} Foot where it rests under the body, as `[x, z]` */

/** A point of the body's own frame, in the world. */
export function outward({ x, z, turn }, [px, pz]) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [x + px * c + pz * s, z - px * s + pz * c];
}

/** A point of the world, in the body's own frame. */
export function inward({ x, z, turn }, [wx, wz]) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [dx, dz] = [wx - x, wz - z];
  return [dx * c - dz * s, dx * s + dz * c];
}

/**
 * @param {Object} spec
 * @param {number} spec.stride ground covered between two landings of one foot
 * @param {number} spec.duty the share of that time a foot is down, at least 0.5
 * @param {number} spec.lift how high a foot comes
 * @param {number} spec.perRadian ground that a radian of turning uses up
 * @param {Record<string, Foot>} spec.feet each with a `phase` of 0 to `duty`
 * @param {Walk[]} walks in order of time, each from where the one before ended
 */
export function walker({ stride, duty, lift, perRadian, feet }, walks) {
  const ways = walks.map(({ from, to, way }) => {
    const parts = way.slice(1).map((b, i) => {
      const a = way[i];
      return { a, b, long: Math.hypot(b.x - a.x, b.z - a.z) + perRadian * Math.abs(b.turn - a.turn) };
    });
    const long = parts.reduce((sum, p) => sum + p.long, 0);
    // A whole number of strides, so that every foot is down and home at the end.
    const step = long / Math.max(1, Math.round(long / stride));
    return { from, to, way, parts, long, step };
  });

  /** Where the body is when `s` of the way of `walk` is behind it. */
  function along({ parts, way }, s) {
    let left = s;
    for (const { a, b, long } of parts) {
      if (left <= long) {
        const k = long ? clamp(left / long) : 1;
        return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), turn: mix(a.turn, b.turn, k) };
      }
      left -= long;
    }
    return { ...way[way.length - 1] };
  }

  /** Where foot `spec` is set down for the `n`th time, in the world. */
  function planted(walk, spec, n) {
    let s = (n - spec.phase + duty / 2) * walk.step;
    // The first and the last landing are those of standing still.
    if (s < walk.step * 0.5) s = 0;
    if (s > walk.long - walk.step * 0.5) s = walk.long;
    return outward(along(walk, s), spec.at);
  }

  /**
   * @param {number} t
   * @returns {Place & { going: number, gone: number, feet: Record<string, number[]> }} `going` 0 to 1:
   *   how much it is on its way; `gone` the ground behind it, for a bob; each foot as `[x, y, z]`
   *   away from where it rests, in the body's own frame
   */
  return function at(t) {
    let walk = ways[0];
    for (const next of ways) if (t >= next.from) walk = next;
    const k = clamp((t - walk.from) / (walk.to - walk.from));
    // Gently off and gently to rest, at an even pace between.
    const soft = Math.min(0.2, 0.4 / (walk.to - walk.from));
    const paced = k < soft ? (k * k) / (2 * soft) : k > 1 - soft
      ? 1 - soft - (1 - k) ** 2 / (2 * soft) : k - soft / 2;
    const s = (paced / (1 - soft)) * walk.long;
    const body = along(walk, s);
    /** @type {Record<string, number[]>} */
    const out = {};
    for (const [name, spec] of Object.entries(feet)) {
      const cycle = s / walk.step + spec.phase;
      const n = Math.floor(cycle);
      const u = cycle - n;
      let [wx, wz] = planted(walk, spec, n);
      let y = 0;
      if (u > duty) {
        const v = (u - duty) / (1 - duty);
        const [nx, nz] = planted(walk, spec, n + 1);
        const over = ease(0, 1, v);
        [wx, wz] = [mix(wx, nx, over), mix(wz, nz, over)];
        y = lift * Math.sin(Math.PI * v);
      }
      const [lx, lz] = inward(body, [wx, wz]);
      out[name] = [lx - spec.at[0], y, lz - spec.at[1]];
    }
    return { ...body, going: ease(0, soft, k) * (1 - ease(1 - soft, 1, k)), gone: s, feet: out };
  };
}

const rest = new Vector3();
const now = new Vector3();

/**
 * A thin leg of one bone from its hip to its foot: turn and stretch it, so that
 * the hip is at `hip` and the foot is exactly at `foot`. `hip0` and `foot0` are
 * where they were built; the bone hangs on something whose pivot is `under`.
 */
export function reach(bone, hip0, foot0, hip, foot, under = [0, 0, 0]) {
  rest.set(foot0[0] - hip0[0], foot0[1] - hip0[1], foot0[2] - hip0[2]);
  now.set(foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]);
  const size = now.length() / rest.length();
  bone.position.set(hip[0] - under[0], hip[1] - under[1], hip[2] - under[2]);
  bone.quaternion.setFromUnitVectors(rest.normalize(), now.normalize());
  bone.scale.set(size, size, size);
}
