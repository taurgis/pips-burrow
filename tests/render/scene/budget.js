/** What an idea draws, for the budget (docs/architecture.md, "Budgets": all ideas of a level together
 *  12 calls and 12,000 triangles on High, half on Balanced, a fifth on Battery saver). */

/** @param {any} object @returns {{ calls: number, triangles: number }} */
export function cost(object) {
  let calls = 0;
  let triangles = 0;
  object.traverse((node) => {
    if (!node.isMesh) return;
    calls += 1;
    const corners = node.geometry.index?.count ?? node.geometry.attributes.position.count;
    triangles += (corners / 3) * (node.isInstancedMesh ? node.count : 1);
  });
  return { calls, triangles };
}
