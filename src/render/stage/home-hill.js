/**
 * @file Pip's own hill, or one guest moving in, on this canvas
 * (`StageView.showHill`). Package R1 makes it (docs/plan.md); until then there
 * is none, and nothing leads to it.
 */

/**
 * A picture of Pip's hill, in the form StageView draws: a scene and a camera,
 * `resize(width, height)`, `update(dt)` that says whether the picture changed,
 * and what StageView passes on.
 * @typedef {{ scene: any, camera: any, show(home: { guests: string[], treasures: string[], arriving?: string },
 *     sound?: (name: import('../../contracts.js').GuestSound) => void): void,
 *   resize(width: number, height: number): void, update(dt: number): boolean, at(x: number, y: number): string|null,
 *   act(key?: string): void, setQuality(preset: import('../../contracts.js').QualityPreset): void,
 *   setCalm(calm: boolean): void, dispose(): void, readonly lively: boolean, readonly settled: boolean }} HomeHill
 */

/** @type {(() => HomeHill) | null} */
export const createHomeHill = null;
