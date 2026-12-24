/**
 * The gap test itself: the balls of everybody in a picture, against each other
 * and against what is solid (docs/architecture.md section 2). A plan is anything
 * with `end` and `sample(t)`, so a test can hand in a spoiled one.
 */

import { ballsOf } from '../../src/render/travel/body.js';
import { SPRING } from '../../src/shared/layout.js';

/** Pictures a second. */
export const RATE = 25;
/** How deep somebody may be in something solid: a foot that rolls. Never more. */
export const DEPTH = 0.02;
/** Between two that can be seen there has to be more than this. Never less. */
export const GAP = 0;

const standing = new Map();

/** `ballsOf`, kept for who stands or peeks: that asks for much work, and for the same balls again and
 *  again. Where somebody is makes no difference to them. */
function shapeOf(animal, pose) {
  if (pose.how !== 'stand' && pose.how !== 'peek') return ballsOf(animal, pose.how, pose.k, pose);
  const key = `${animal} ${pose.little} ${pose.how} ${pose.k} ${pose.far} ${pose.low} ${pose.twist}`;
  let balls = standing.get(key);
  if (!balls) {
    balls = ballsOf(animal, pose.how, pose.k, pose);
    standing.set(key, balls);
  }
  return balls;
}

/** Balls of the figure frame in the world: tilt and turn (order YXZ), then the place. */
export function worldBalls(animal, pose) {
  const [pitch, roll] = pose.tilt ?? [0, 0];
  const [sy, cy] = [Math.sin(pose.turn), Math.cos(pose.turn)];
  const [sp, cp, sr, cr] = [Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
  const balls = shapeOf(animal, pose);
  const out = new Float64Array(balls.length * 4);
  for (let i = 0; i < balls.length; i += 1) {
    const ball = balls[i];
    const x = ball[0];
    const y = ball[1];
    const z = ball[2];
    const rx = x * cr - y * sr;
    const ry = x * sr + y * cr;
    const py = ry * cp - z * sp;
    const pz = ry * sp + z * cp;
    out[i * 4] = rx * cy + pz * sy + pose.x;
    out[i * 4 + 1] = py + pose.y;
    out[i * 4 + 2] = -rx * sy + pz * cy + pose.z;
    out[i * 4 + 3] = ball[3];
  }
  return out;
}

/** A sphere round all balls, to pass over pairs that are far apart. */
function around(balls) {
  const n = balls.length / 4;
  let [x, y, z] = [0, 0, 0];
  for (let i = 0; i < balls.length; i += 4) {
    x += balls[i] / n;
    y += balls[i + 1] / n;
    z += balls[i + 2] / n;
  }
  let radius = 0;
  for (let i = 0; i < balls.length; i += 4) radius = Math.max(radius, length(balls[i] - x, balls[i + 1] - y, balls[i + 2] - z) + balls[i + 3]);
  return { x, y, z, radius };
}

/** A distance. Math.hypot is many times slower, and this is most of the work of the test. */
const length = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

/**
 * The room between two strings of balls; below 0 they are in each other. `round`
 * is the sphere round the second one: a ball that is further from it than the
 * least room so far cannot make that smaller.
 */
export function between(a, b, round = around(b)) {
  let least = Infinity;
  for (let i = 0; i < a.length; i += 4) {
    const [x, y, z, r] = [a[i], a[i + 1], a[i + 2], a[i + 3]];
    if (length(x - round.x, y - round.y, z - round.z) - r - round.radius >= least) continue;
    for (let j = 0; j < b.length; j += 4) {
      const gap = length(x - b[j], y - b[j + 1], z - b[j + 2]) - r - b[j + 3];
      if (gap < least) least = gap;
    }
  }
  return least;
}

/** How deep a ball is in a block: how far it would have to go to be out. 0 or less when it is clear. */
export function into(x, y, z, r, [[x0, y0, z0], [x1, y1, z1]]) {
  const dx = Math.max(x0 - x, 0, x - x1);
  const dy = Math.max(y0 - y, 0, y - y1);
  const dz = Math.max(z0 - z, 0, z - z1);
  if (dx > 0 || dy > 0 || dz > 0) return r - length(dx, dy, dz);
  return r + Math.min(x - x0, x1 - x, y - y0, y1 - y, z - z0, z1 - z);
}

/** The two mushroom caps as blocks, pressed down as far as the picture says. */
function caps(layout, springs) {
  return layout.springs.map(([x, y, z], side) => [
    [x - SPRING.halfX, y, z - SPRING.halfZ],
    [x + SPRING.halfX, y + SPRING.top - SPRING.press * springs[side], z + SPRING.halfZ],
  ]);
}

export function createReport() {
  return { gap: Infinity, depth: 0, over: 0, frames: 0, closest: [] };
}

/** The lids of the shaft holes as blocks: two halves that slide apart from the middle. */
function lids(layout, hatches) {
  return (layout.hatches ?? []).flatMap(([low, high], i) => {
    const open = hatches?.[i] ?? 0;
    const middle = (low[0] + high[0]) / 2;
    const half = ((high[0] - low[0]) / 2) * (1 - open);
    if (open >= 1) return [];
    return [
      [low, [low[0] + half, high[1], high[2]]],
      [[high[0] - half, low[1], low[2]], high],
    ].map(([from, to]) => [[Math.min(from[0], middle), from[1], from[2]], to]);
  });
}

/** Whoever does not hang on a ladder or fly may not stand over a hole whose lid is open. */
function floats(layout, hatches, pose) {
  if (pose.how === 'climb' || pose.how === 'leap' || pose.how === 'ball') return false;
  return (layout.hatches ?? []).some(([low, high], i) => (hatches?.[i] ?? 0) > 0.5
    && Math.abs(pose.x - (low[0] + high[0]) / 2) < (high[0] - low[0]) / 2
    && Math.abs(pose.y - high[1]) < 0.02 && pose.z > low[2] && pose.z < high[2]);
}

/** Keep the worst few, for whoever has to mend the way. */
function note(report, entry) {
  report.closest.push(entry);
  report.closest.sort((a, b) => a.room - b.room);
  if (report.closest.length > 5) report.closest.pop();
}

/**
 * Walk through a plan picture by picture and add what was found to `report`.
 * @param {object} report of `createReport` @param {object} layout @param {readonly object[]} crew
 * @param {{ end: number, sample(t: number): { poses: Map<number, object>, springs: number[] } }} plan
 * @param {string} scenario said with whatever is found
 */
export function measure(report, layout, crew, plan, scenario) {
  const known = new Map();
  const steps = Math.ceil(plan.end * RATE);
  for (let step = 0; step <= steps; step += 1) {
    const t = Math.min(plan.end, step / RATE);
    const { poses, springs, hatches } = plan.sample(t);
    report.frames += 1;
    const solids = [...layout.solids, ...caps(layout, springs), ...lids(layout, hatches)];
    const moved = new Set();
    for (const [id, pose] of poses) {
      const key = `${pose.x.toFixed(4)} ${pose.y.toFixed(4)} ${pose.z.toFixed(4)} ${pose.turn.toFixed(3)} ${pose.how} ${pose.k.toFixed(3)}`;
      const before = known.get(id);
      if (floats(layout, hatches, pose)) {
        report.over += 1;
        note(report, { room: -1, scenario, t, who: `${crew[id].animal} ${id} (${pose.how}) stands over an open hole` });
      }
      if (before?.key === key && !(springs[0] || springs[1] || hatches?.some((open) => open > 0 && open < 1))) continue;
      // a little one has balls of its own: it is smaller than its grown-up, and not the same
      const balls = worldBalls(crew[id].animal, crew[id].little ? { ...pose, little: true } : pose);
      known.set(id, { key, balls, round: around(balls), pose });
      moved.add(id);
    }
    const all = [...known];
    for (let i = 0; i < all.length; i += 1) {
      const [a, one] = all[i];
      for (let j = i + 1; j < all.length; j += 1) {
        const [b, other] = all[j];
        if (!moved.has(a) && !moved.has(b)) continue;
        const { round: p } = one;
        const { round: q } = other;
        if (length(p.x - q.x, p.y - q.y, p.z - q.z) - p.radius - q.radius > Math.min(report.gap, 0.3)) continue;
        const room = between(one.balls, other.balls, q);
        if (room < report.gap) report.gap = room;
        if (room <= GAP || room <= (report.closest.at(-1)?.room ?? Infinity)) {
          note(report, { room, scenario, t, who: `${crew[a].animal} ${a} (${one.pose.how}) and ${crew[b].animal} ${b} (${other.pose.how})` });
        }
      }
    }
    for (const id of moved) {
      const { balls, round, pose } = known.get(id);
      // a block that the sphere round somebody does not reach is reached by none of its balls
      const near = solids.filter((block) => into(round.x, round.y, round.z, round.radius, block) > 0);
      for (let i = 0; i < balls.length; i += 4) {
        for (const block of near) {
          const depth = into(balls[i], balls[i + 1], balls[i + 2], balls[i + 3], block);
          if (depth <= report.depth) continue;
          report.depth = depth;
          if (depth > DEPTH) {
            const at = [balls[i], balls[i + 1], balls[i + 2]].map((v) => v.toFixed(2)).join(' ');
            note(report, { room: -depth, scenario, t, who: `${crew[id].animal} ${id} (${pose.how} ${pose.k.toFixed(2)}) at ${at} in block ${JSON.stringify(block.map((p) => p.map((v) => +v.toFixed(2))))}` });
          }
        }
      }
    }
  }
  return report;
}

export const good = (report) => report.gap > GAP && report.depth <= DEPTH && report.over === 0;
