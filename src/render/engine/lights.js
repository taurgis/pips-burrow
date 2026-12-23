/**
 * @file The light of every picture the game draws: the board, and Pip and the
 * pool on the screens.
 */

import { DirectionalLight, HemisphereLight } from 'three';

const SKY = 1.55;
/** Without the fill the sky does its share of lighting what lies flat. */
const SKY_ALONE = 1.75;

/**
 * Warm sky from above and a low sun from the front left. With `shadows`, as on
 * the board, the sun can also cast one over the board, and a cool fill comes from
 * behind. The engine decides per quality whether it does cast.
 *
 * @param {import('three').Scene} scene
 * @param {{ shadows?: boolean }} [options]
 * @returns {DirectionalLight} the sun
 */
export function addLights(scene, { shadows = false } = {}) {
  const sun = new DirectionalLight('#fff0d2', 2.35);
  const sky = new HemisphereLight('#fff7df', '#7d70a8', SKY);
  scene.add(sky, sun);
  if (!shadows) {
    sun.position.set(-4, 8, 7);
    return sun;
  }
  // The board stands upright (contracts.js): the sun comes from the front and above.
  sun.position.set(-5, 8, 12);
  sun.target.position.set(0, 0, 0);
  // Covers the board with Pip beside it.
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 2, far: 32 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  const fill = new DirectionalLight('#b9e8ff', 0.45);
  fill.position.set(8, 6, -10);
  scene.add(sun.target, fill);
  sun.userData = { sky, fill };
  return sun;
}

/**
 * Battery saver leaves the fill from behind out: one light less to work out for
 * every pixel.
 *
 * @param {DirectionalLight} sun from `addLights(scene, { shadows: true })`
 * @param {boolean} wanted
 */
export function useFill(sun, wanted) {
  const { sky, fill } = sun.userData;
  fill.visible = wanted;
  sky.intensity = wanted ? SKY : SKY_ALONE;
}
