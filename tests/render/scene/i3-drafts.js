/** The drafts that the board tests of one way, the mouse and the badger play. */
import { drafts } from '../../../tools/clip/boards.mjs';
import { draftsWith } from './drafts.js';

/** What may go with an idea, as a field or a letter of the level data. */
const COMPANIONS = [
  (level) => level.ends, (level) => level.rows.join('').includes('*'), (level) => level.rows.join('').includes('#'),
  (level) => level.signs, (level) => level.shafts, (level) => level.mixed, (level) => level.photos,
  (level) => level.nests, (level) => level.bends, (level) => level.bed, (level) => level.rooms,
  (level) => level.queue, (level) => level.out?.length > 1,
];

/** Ten drafts with the idea: one for every idea that goes with it, then the first others. */
export function ten(uses) {
  const fits = drafts().filter(uses);
  const picked = new Set();
  for (const goesWith of COMPANIONS) {
    const next = [...picked].some(goesWith) ? undefined : fits.find(goesWith);
    if (next && picked.size < 10) picked.add(next);
  }
  for (const level of fits) if (picked.size < 10) picked.add(level);
  const ids = new Set([...picked].map((level) => level.id));
  return draftsWith((level) => ids.has(level.id));
}
