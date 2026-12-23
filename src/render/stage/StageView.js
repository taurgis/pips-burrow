/**
 * @file The canvas of the start screen and of Pip's hill. A stand-in from package
 * A0 that draws nothing; H1 makes the start screen's, R1 the hill
 * (docs/plan.md).
 */

/** @param {HTMLCanvasElement} _canvas @returns {import('../../contracts.js').StageView} */
export function createStage(_canvas) {
  return {
    showPip() {},
    showHill() {},
    at: () => null,
    act() {},
    setCalm() {},
    update() {},
    resize() {},
    dispose() {},
    lively: false,
    settled: true,
  };
}
