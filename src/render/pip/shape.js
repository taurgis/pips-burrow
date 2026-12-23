/**
 * @file The shape of the fox that all Pip games share, fitted to this game's
 * legs (extras.js).
 */

import { BONES, SIZE } from './pipModel.js';

/**
 * The stub of a hind leg, stretched from hips to foot, is tucked away inside
 * the haunch, and each haunch hangs on a bone of its own. Sitting, he looks
 * exactly as before.
 */
export function fitShape(geometry) {
  const { position, skinIndex, skinWeight } = geometry.attributes;
  const bone = (name) => BONES.findIndex((entry) => entry.name === name);
  const hips = bone('hips');
  const feet = [bone('footL'), bone('footR')];
  const haunches = [bone('haunchL'), bone('haunchR')];
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== hips) continue;
    const other = skinIndex.getY(i);
    if (feet.includes(other)) {
      const side = other === feet[0] ? 1 : -1;
      position.setXYZ(i, side * 0.11 * SIZE, 0.11 * SIZE, -0.02 * SIZE);
      skinWeight.setXY(i, 1, 0);
    } else if (other === hips) {
      // Only the haunches hang on the hips alone.
      const haunch = haunches[position.getX(i) > 0 ? 0 : 1];
      skinIndex.setXY(i, haunch, haunch);
    }
  }
  return geometry;
}
