/**
 * @file Levels 91 to 100, at the stream: the squirrel, so that two stand outside, and a party halfway
 * through the journey (docs/level-plan.md). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // Pip waits and the squirrel does the work: one mole upstairs and one rabbit below have to
  // change homes.
  { id: 91, place: 'stream', rows: ['rrm', 'mmr'], out: 'ps', plan: [{ way: 0, side: 0, who: 1 }, { way: 1, side: 0, who: 1 }, { way: 0, side: 1, who: 1 }], role: 'show', dots: 1, lesson: { idea: 'two' } },
  // The hedgehogs in the middle stay; an otter and a toad have each other’s place.
  { id: 92, place: 'stream', rows: ['ott', 'hhh', 'oot'], out: 'ps', plan: [{ way: 0, side: 1, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 0, side: 0, who: 0 }], role: 'easy', dots: 1 },
  // Two moles wait outside, Pip and the squirrel are in the hill: each mole fetches one of them.
  { id: 93, place: 'stream', rows: ['soo.', 'or..', '.rrp'], out: 'mm', moment: 'carrier', plan: [{ way: 1, side: 0, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 1, side: 0, who: 1 }, { way: 0, side: 1, who: 1 }], role: 'think', dots: 2 },
  // A sleepover with four kinds of guest: the two moles upstairs must not sleep together.
  { id: 94, place: 'stream', rows: ['mtm', 'htr'], out: 'ps', mixed: true, plan: [{ way: 0, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 0, side: 1, who: 0 }], role: 'small', dots: 1 },
  // A round hill with a ladder: the long tunnel becomes the toads’, the two rabbits go to the top.
  { id: 95, place: 'stream', rows: ['.tt.', 'trrt', '.tt.'], shafts: [2], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 3, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 1 }], role: 'think', dots: 2 },
  // Four little tunnels, each of them mixed, and Mouse moves upstairs to make room.
  { id: 96, place: 'stream', rows: ['tm', 'rh', 'tr', '*m'], plan: [{ way: 0, side: 0 }, { way: 3, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 1 }], role: 'easy', dots: 1 },
  // Pip and the squirrel are both inside: one long tunnel for the moles, one for the toads
  // and Badger.
  { id: 97, place: 'stream', rows: ['mstt', 'mt#p'], out: 'mm', plan: [{ way: 0, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 0, side: 0, who: 1 }, { way: 1, side: 1, who: 1 }, { way: 1, side: 1, who: 1 }, { way: 0, side: 0, who: 1 }], role: 'think', dots: 2 },
  // The top tunnel matches its photo already, and yet the way to the second photo goes through it.
  { id: 98, place: 'stream', rows: ['rmo', 'rmr', 'omo'], photos: ['rmo', 'mrm', ''], plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // An hourglass with Pip and the squirrel inside: the long tunnels get rid of their odd ones
  // through the two who wait.
  { id: 99, place: 'stream', rows: ['.mr.', 'hmps', 'hhmh', '.hh.'], out: 'mr', plan: [{ way: 1, side: 1, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 2, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 1, side: 0, who: 0 }, { way: 0, side: 1, who: 1 }, { way: 1, side: 0, who: 1 }], role: 'peak', dots: 3 },
  // The party halfway: the otters are ready, and the three other families each have somebody
  // staying next door.
  { id: 100, place: 'stream', rows: ['mhhh', 'oooo', 'hrmm', 'mrrr'], out: 'ps', plan: [{ way: 3, side: 1, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 0, side: 1, who: 0 }, { way: 2, side: 1, who: 0 }, { way: 3, side: 0, who: 0 }], role: 'feast', dots: 1 },
];
