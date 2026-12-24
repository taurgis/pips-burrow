/**
 * @file Behind the start screen: draw one part into a single pixel, so that the
 * first picture of a level has nothing left to make. Shadows, buffers and much of
 * a program are only made at a draw, and a draw of nothing makes nothing ready,
 * so what is hidden or empty is shown for this one draw (from Pip's Fireflies).
 */

/** @param {any} renderer @param {any} scene @param {any} camera @param {any} part in the scene */
export function warmDraw(renderer, scene, camera, part) {
  const undo = [];
  const change = (object, key, value) => {
    const before = object[key];
    undo.push(() => { object[key] = before; });
    object[key] = value;
  };
  const under = new Set();
  part.traverse((child) => under.add(child));
  scene.traverse((child) => {
    if (child.isMesh && !under.has(child)) change(child, 'visible', false);
  });
  for (let up = part.parent; up && up !== scene; up = up.parent) change(up, 'visible', true);
  for (const child of under) {
    change(child, 'visible', true);
    change(child, 'frustumCulled', false);
    if (child.count === 0) change(child, 'count', 1);
    if (child.geometry?.drawRange.count === 0) change(child.geometry.drawRange, 'count', 3);
  }
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, 1, 1);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  // Backwards: a mesh that holds the part was hidden first and then shown.
  for (const step of undo.reverse()) step();
}
