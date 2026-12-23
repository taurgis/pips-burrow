/** @file The mouse and the badger: they are at home everywhere, and the badger never comes out. */
import { BADGER, MOUSE, familyOfLetter, lettersOf } from '../../../src/shared/hill.js';
import { replaceOne } from './kit.js';

/** The level with this animal as one of each family that lives there. */
function asFamily(/** @type {any} */ level, /** @type {string} */ letter) {
  const families = [...new Set([...lettersOf(level)].filter((other) => familyOfLetter(other)).map((other) => other.toLowerCase()))];
  return families.map((family) => ({ ...level, rows: level.rows.map((row) => row.replaceAll(letter, family)) }));
}

const uses = (/** @type {string} */ letter) => (/** @type {any} */ level) => level.rows.join('').includes(letter);

/** Once it is in a tunnel, it does not come out of it any more. */
function stays(/** @type {any} */ hill, /** @type {any[][]} */ ways) {
  const id = lettersOf(hill.level).indexOf(MOUSE);
  return ways.some((turns) => {
    const went = turns.findIndex((turn) => turn.came === id);
    return turns.filter((turn) => turn.came === id).length <= 1 && turns.slice(Math.max(0, went)).every((turn) => turn.popped !== id);
  });
}

/** @type {import('./kit.js').ToolIdea} */
export const mouse = {
  name: 'mouse',
  from: 61,
  uses: uses(MOUSE),
  without: (level) => asFamily(level, MOUSE),
  easy: stays,
  touches: (hill, turn) => [turn.came, turn.popped].includes(lettersOf(hill.level).indexOf(MOUSE)),
  phase: 'crew',
  put: (bench, R) => replaceOne(bench, MOUSE, R),
};

/** @type {import('./kit.js').ToolIdea} */
export const badger = {
  name: 'badger',
  from: 81,
  uses: uses(BADGER),
  without: (level) => asFamily(level, BADGER),
  touches: (hill, turn) => turn.line.some((spot) => turn.before.spots[spot] === lettersOf(hill.level).indexOf(BADGER)),
  phase: 'crew',
  put: (bench, R) => replaceOne(bench, BADGER, R),
};
