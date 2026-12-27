/**
 * @file Work in small steps, so that no one step holds up the page (pips-engine). Once the
 * start screen is up, what the first level needs is prepared behind it; a tap that opens a
 * level makes what is left ready, with the screen still in front (`level-stage.js`).
 */

export { createWarmUp } from 'pips-engine/look/warm.js';
