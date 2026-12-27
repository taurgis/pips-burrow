/**
 * @file The shapes of the little rabbit, mole and hedgehog: the grown animal's
 * shapes, its head larger, its snout short, its legs short, in a pale baby coat,
 * with a tuft of down on top. Young hedgehogs still show their first, white
 * spines among the brown ones. How they move: little-pose.js.
 */

import { Color } from 'three';
import { flat, part } from './parts.js';
import { bendQuad, jointsOf, legLength } from './quad.js';
import { neutralOf } from './quad-pose.js';
import {
  littleHedgehog, littleMole, littleRabbit, onHead, SNOUT,
} from './little-pose.js';
import { hedgehog } from 'pips-engine/creatures/animals/hedgehog.js';
import { mole } from './mole.js';
import { rabbit } from './rabbit.js';

const HEAD_JOINTS = ['head', 'eyes', 'nose', 'earL', 'earR'];
const WHITE = new Color('#fffaf2');

/** The snout of the grown animal drawn in, before the head is made larger. */
function shorten(shape, headZ, muzzle) {
  if (muzzle >= 1 || shape.type === 'ConeGeometry') return shape;
  const at = shape.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const dz = at.getZ(i) - headZ;
    if (dz > SNOUT) at.setZ(i, headZ + SNOUT + (dz - SNOUT) * muzzle);
  }
  return shape;
}

/** Lighter, as a baby's coat is. Dark eyes and noses stay dark. */
function fade(shape, much) {
  const colour = shape.attributes.color;
  const c = new Color();
  for (let i = 0; i < colour.count; i += 1) {
    c.fromArray(colour.array, i * 3);
    if (c.r + c.g + c.b < 0.25) continue;
    c.lerp(WHITE, much).toArray(colour.array, i * 3);
  }
}

/** One part of the grown animal, fitted onto the little one. */
function fit({ joint, shape, line }, grown, little, make) {
  const [hx, hy, hz] = grown.head;
  if (HEAD_JOINTS.includes(joint)) {
    const [x, y, z] = onHead([0, hy, hz], grown, little, make);
    shorten(shape, hz, make.muzzle).translate(-hx, -hy, -hz).scale(make.head, make.head, make.head).translate(x, y, z);
    if (joint.startsWith('ear') && make.ears !== 1 && little[joint]) {
      const [ex, ey, ez] = little[joint];
      shape.translate(-ex, -ey, -ez).scale(make.ears ** 0.5, make.ears, make.ears ** 0.5).translate(ex, ey, ez);
    }
  } else if (joint.startsWith('leg_')) {
    const foot = joint.slice(4);
    const [x, y, z] = grown.hips[foot];
    const long = legLength(little, foot) / legLength(grown, foot);
    shape.translate(-x, -y, -z).scale(1.12, long, 1.12).translate(...little.hips[foot]);
  } else if (joint.startsWith('paw_')) {
    const [x, y, z] = grown.paws[joint.slice(4)];
    shape.translate(-x, -y, -z).scale(make.paws, make.paws, make.paws).translate(x, y, z);
  } else if (joint !== 'ball') {
    shape.translate(0, little.body[1] - grown.body[1], 0);
  }
  return { joint, shape, line };
}

/** A few soft hairs that stick up, on the crown. */
function tuft([x, y, z], colour, seg) {
  return [[-0.035, -0.02, 0.5], [0, 0.012, 0], [0.038, -0.018, -0.55]].map(([dx, dy, roll]) => part(
    'head', flat([x + dx, y + dy, z], [0.014, 0.05, 0.014], seg, colour, [-0.2, 0, roll]),
  ));
}

/**
 * @param {import('./kinds.js').Kind} kind the grown animal
 * @param {typeof littleRabbit} pose
 * @param {{ tuft?: [number, string], whiteSpines?: boolean }} [look]
 * @returns {import('./kinds.js').Kind}
 */
function littleKind(kind, pose, look = {}) {
  const { grown, plan, make } = pose;
  return {
    name: `little ${kind.name}`,
    size: make.size,
    joints: jointsOf(plan),
    neutral: neutralOf(plan),
    /* In the same lists as the grown animal gives them, so no step of loading is longer than its. */
    *parts(preset) {
      let cones = 0;
      const made = kind.parts(preset);
      let first = true;
      for (const some of Array.isArray(made) ? [made] : made) {
        const list = some.map((each) => {
          const spine = each.shape.type === 'ConeGeometry';
          const fitted = fit(each, grown, plan, make);
          // Every other spine is still one of the white ones it was born with.
          if (spine) cones += 1;
          fade(fitted.shape, spine && look.whiteSpines && cones % 2 ? 0.85 : make.pale);
          return fitted;
        });
        if (first && look.tuft && preset === 'high') {
          const [up, colour] = look.tuft;
          const [x, y, z] = plan.head;
          list.push(...tuft([x, y + up, z + 0.02], colour, [4, 2]));
        }
        first = false;
        yield list;
      }
    },
    shape: pose.shape,
    bend: (rig, s) => bendQuad(plan, rig, s),
  };
}

export const rabbitKit = littleKind(rabbit, littleRabbit, { tuft: [0.265, '#fff2f5'] });
export const molePup = littleKind(mole, littleMole, { tuft: [0.21, '#b9bdf0'] });
export const hoglet = littleKind(hedgehog, littleHedgehog, { whiteSpines: true });
