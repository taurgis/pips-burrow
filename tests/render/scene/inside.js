/**
 * What an idea draws where animals come has to lie inside its blocks of
 * `layout.solids`, because that is what the gap test measures. Every idea's test
 * asks this about its props.
 */
import { Vector3 } from 'three';

const point = new Vector3();

/**
 * The vertices of everything drawn under `object` that lie in none of the blocks, ink lines left
 * out. @param {any} object @param {readonly import('../../../src/contracts.js').Block[]} blocks
 * @returns {string[]} the first few, as text
 */
export function outside(object, blocks, tolerance = 0.005) {
  object.updateMatrixWorld(true);
  /** @type {string[]} */
  const found = [];
  object.traverse((node) => {
    if (!node.isMesh || node.userData.ink) return;
    const at = node.geometry.attributes.position;
    for (let i = 0; i < at.count && found.length < 8; i += 1) {
      point.fromBufferAttribute(at, i).applyMatrix4(node.matrixWorld);
      const p = [point.x, point.y, point.z];
      if (!blocks.some(([from, to]) => p.every((v, k) => v >= from[k] - tolerance && v <= to[k] + tolerance))) {
        found.push(`${node.name}: ${p.map((v) => v.toFixed(3)).join(' ')}`);
      }
    }
  });
  return found;
}
