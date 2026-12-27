/**
 * Calm motion: Pip holds his pose. Only his breath and his blinks go on, so a test cannot ask for
 * the very same numbers twice, only that nothing moves further than a breath takes it. From
 * pips-engine `tests/helpers/still.js`.
 */
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';

/** A breath moves a bone this far, and turns one this much; glad eyes are squashed away. */
const FAR = 0.016;
const TURN = 0.03;
const EYES = new Set(['lids', 'gaze']);

export const holding = (pip) => Object.entries(pip.bones).map(([name, bone]) => ({
  name, position: bone.position.clone(), quaternion: bone.quaternion.clone(), scale: bone.scale.clone(),
}));

export function assertStill(pip, before, message = '') {
  const at = new Vector3();
  const turned = new Quaternion();
  for (const { name, position, quaternion, scale } of before) {
    const bone = pip.bones[name];
    assert.ok(at.copy(bone.position).distanceTo(position) < FAR, `${message} ${name} moved`);
    assert.ok(turned.copy(bone.quaternion).angleTo(quaternion) < TURN, `${message} ${name} turned`);
    if (!EYES.has(name)) assert.ok(at.copy(bone.scale).distanceTo(scale) < 0.13, `${message} ${name} grew`);
  }
}
