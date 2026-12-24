/** What an idea draws, counted as `docs/architecture.md` section 7 counts it: draw calls and triangles. */

/** @param {any} object @returns {{ calls: number, triangles: number }} */
export function drawnBy(object) {
  let calls = 0;
  let triangles = 0;
  object.traverse((node) => {
    if (!node.isMesh) return;
    calls += 1;
    const { geometry } = node;
    triangles += ((geometry.index?.count ?? geometry.attributes.position.count) / 3) * (node.isInstancedMesh ? node.count : 1);
  });
  return { calls, triangles };
}
