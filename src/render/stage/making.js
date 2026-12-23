/**
 * @file Makes what stands on the start screen one mesh a picture: the program
 * of a material and the upload of a shape then never fall together in one. A
 * thing is made far to the left of every screen, its meshes are drawn one after
 * the other there, and only then does it pop up where it belongs.
 */

/** Far to the left of every screen: drawn, and not seen. */
export const AWAY = -1e4;
/** How long something takes to pop up. */
export const ARRIVE_S = 0.45;

/** Past its size and back. @param {number} since seconds since it began to pop up */
export const pop = (since) => {
  const k = Math.min(1, Math.max(0, since / ARRIVE_S)) - 1;
  return 1 + 2.7 * k * k * k + 1.7 * k * k;
};

/**
 * When an item may be seen it begins to come in; what may not is put away.
 * With calm motion it is simply there.
 * @param {{ since: number|null }} item @param {boolean} seen @param {boolean} calm
 */
export function arrive(item, seen, calm) {
  if (seen && item.since === null) item.since = calm ? ARRIVE_S : 0;
  else if (!seen) item.since = null;
}

/**
 * Queue the steps that draw a thing's meshes one by one while it is away. They
 * go to the front of the queue, so that one thing is finished before the next
 * is begun.
 * @param {(() => unknown)[]} queue @param {any} group already in the scene
 * @param {() => void} done
 */
export function oneByOne(queue, group, done) {
  group.position.x = AWAY;
  const meshes = [];
  group.traverse((node) => {
    if (node.isMesh && node.visible) meshes.push({ node, culled: node.frustumCulled });
  });
  for (const { node } of meshes) node.visible = false;
  queue.unshift(...meshes.map(({ node }) => () => {
    node.visible = true;
    node.frustumCulled = false;
  }), () => {
    for (const { node, culled } of meshes) node.frustumCulled = culled;
    done();
  });
}
