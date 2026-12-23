/**
 * @file Pip's hill, the screen with the guests and treasures, from package R1 on
 * (docs/plan.md). Until then there is none, and the start screen has no button
 * for it. R1 puts its screen here: it gets the shared canvas through `stage`,
 * and the back button that is already on the device's back button.
 */

/**
 * @typedef {(deps: {
 *   callbacks: import('../../contracts.js').HomeCallbacks,
 *   back: HTMLElement,
 *   stage: ReturnType<typeof import('./stage.js').createStageHost>,
 * }) => { node: HTMLElement, draw(): HTMLElement, close?(): void, back?(): boolean }} HillScreen
 */

/** @type {HillScreen|null} */
export const createHillScreen = null;
