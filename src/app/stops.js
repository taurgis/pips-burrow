/** @file Places on the screen: where the keyboard walks over the board, and the room the buttons take. */

/** The room the buttons take, and what a card asks for on top of that. */
export function widest(insets, covers) {
  const side = (name) => Math.max(insets[name], covers?.[name] ?? 0);
  return { top: side('top'), right: side('right'), bottom: side('bottom'), left: side('left') };
}

/** Every way in, and with two outside each of them.
 *  @param {import('../contracts.js').Board} board @param {import('../contracts.js').Hill} hill @param {boolean} two */
export function stopsOf(board, hill, two) {
  const ways = hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
    .filter((side) => way.open[side])
    .map((side) => board.screenOf({ way: index, side })));
  return two ? [...ways, board.screenOf({ who: 0 }), board.screenOf({ who: 1 })] : ways;
}
