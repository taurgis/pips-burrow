/**
 * @file Pip's paw with one finger out, which shows where to tap (taken from the
 * other Pip games, docs/architecture.md section 6). The tip of the finger is at
 * (0, -`HAND_RAISE`), pointing up and to the left.
 */

import {
  blob, cyl, DETAIL, merge, soft,
} from '../engine/geo.js';

/** How far under its origin the hand is built, so that all of it lies under 0. */
export const HAND_RAISE = 0.09;

const FUR = '#f08a35';
const PAD = '#fff3dc';
const CUFF = '#19b8d0';

/** @param {'high'|'balanced'|'saver'} preset */
export function handGeometry(preset) {
  const detail = DETAIL[preset];
  const lean = 0.6;
  /** A place so far along the finger from its tip, and so far to its side. */
  const at = (along, off, z = 0) => /** @type {[number, number, number]} */ ([
    Math.sin(lean) * along + Math.cos(lean) * off, -Math.cos(lean) * along + Math.sin(lean) * off - HAND_RAISE, z,
  ]);
  const part = (c, r, colour) => blob({ c, r, seg: detail.mid, rot: [0, 0, lean] }, soft(colour));
  return merge([
    part(at(0.17, 0), [0.07, 0.19, 0.07], FUR),
    part(at(0.035, 0, 0.035), [0.045, 0.05, 0.05], PAD),
    part(at(0.4, 0.07), [0.17, 0.15, 0.1], FUR),
    part(at(0.34, 0.14, 0.04), [0.06, 0.08, 0.075], FUR),
    part(at(0.33, 0.21, 0.02), [0.052, 0.07, 0.065], FUR),
    part(at(0.34, -0.11, 0.04), [0.06, 0.11, 0.065], FUR),
    cyl({ c: at(0.56, 0.07), r: 0.12, len: 0.1, sides: detail.sides, rot: [0, 0, lean] }, CUFF),
  ]);
}
