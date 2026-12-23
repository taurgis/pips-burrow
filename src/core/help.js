/**
 * @file Pip's help, one step further each time, always along a shortest way (docs/design.md
 * section 5). 1: this tunnel is where something can be done. 2: from this side. 3: the push itself.
 */

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Help} Help */

/**
 * @param {Hill} _hill @param {State} state
 * @param {Push[] | null} plan a shortest way from `state`, or null when none was found
 * @param {1|2|3} step
 * @returns {Help} a step back when there is no way to show
 */
export function nextHelp(_hill, state, plan, step) {
  const push = plan?.[0];
  if (!push) return { back: true };
  if (step !== 1) return { step, push };
  return state.out.length > 1 ? { step, way: push.way, who: push.who ?? 0 } : { step, way: push.way };
}
