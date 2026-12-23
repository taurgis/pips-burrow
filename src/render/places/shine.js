/**
 * @file Light that shines, for the evening and the party: soft round patches that
 * add their light to what is behind them. All of them are one drawing. A patch
 * is bright in the middle and nothing at its rim, so it never hides anything,
 * and what stands in front of it is not lit by it.
 */

import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial } from 'three';

/** A middle ring, so that the light falls off softly: how far out and how bright. */
const MID = { at: 0.45, share: 0.38 };

/**
 * @param {number} count how many patches there are
 * @param {number} [ROUND] how many corners a patch has: fewer on Battery saver
 * @returns {{ mesh: any, set(i: number, at: [number, number, number], rx: number, ry: number, colour: any,
 *   strength: number): void, done(): void, dispose(): void }}
 */
export function createShine(count, ROUND = 16) {
  const corners = ROUND * 2 + 1;
  const positions = new Float32Array(count * corners * 3);
  const colours = new Float32Array(count * corners * 3);
  const index = [];
  for (let n = 0; n < count; n += 1) {
    const from = n * corners;
    for (let i = 0; i < ROUND; i += 1) {
      const [a, b] = [from + 1 + i, from + 1 + ((i + 1) % ROUND)];
      index.push(from, a, b, a, a + ROUND, b, b, a + ROUND, b + ROUND);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  geometry.setIndex(index);
  const material = new MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'shine';
  // Patches move; their room is not worked out anew each time.
  mesh.frustumCulled = false;
  const shade = new Color();
  return {
    mesh,
    set(n, [x, y, z], rx, ry, colour, strength) {
      const from = n * corners;
      shade.set(colour).multiplyScalar(strength);
      positions.set([x, y, z], from * 3);
      colours.set([shade.r, shade.g, shade.b], from * 3);
      for (let k = 0; k < ROUND; k += 1) {
        const angle = (k / ROUND) * Math.PI * 2;
        const [c, s] = [Math.cos(angle) * rx, Math.sin(angle) * ry];
        positions.set([x + c * MID.at, y + s * MID.at, z], (from + 1 + k) * 3);
        colours.set([shade.r * MID.share, shade.g * MID.share, shade.b * MID.share], (from + 1 + k) * 3);
        positions.set([x + c, y + s, z], (from + 1 + ROUND + k) * 3);
        colours.set([0, 0, 0], (from + 1 + ROUND + k) * 3);
      }
    },
    done() {
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
