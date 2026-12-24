/**
 * @file Levels 171 to 180, the party on the hill: everybody visits everybody, with sleepovers and photos
 * (docs/level-plan.md section 2). The comment above a level is what there is to see in it.
 */

/** @type {import('../contracts.js').Level[]} */
export const LEVELS = [
  // The party starts with a picture: only otters and bats came, and two photos say who stands where.
  { id: 171, place: 'feast', rows: ['.bob', 'obb.', '.obb'], photos: ['bob', 'bbo', ''], plan: [{ way: 2, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 0 }], role: 'show', dots: 1 },
  // Three name signs, and Mouse has slipped in among the toads in the middle.
  { id: 172, place: 'feast', rows: ['tht.', '.t*t', 'thh.'], signs: 'tth', plan: [{ way: 2, side: 1 }, { way: 0, side: 0 }, { way: 0, side: 0 }, { way: 2, side: 0 }], role: 'easy', dots: 1 },
  // A sleepover round the badger: he takes no notice of anybody, and his neighbours move him along.
  { id: 173, place: 'feast', rows: ['.ott', 'r#r.', '.oto'], mixed: true, plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 0 }, { way: 1, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 1 }], role: 'think', dots: 2 },
  // Two little tunnels: Mouse sits by the red sign of the lower one.
  { id: 174, place: 'feast', rows: ['bhh.', '.*bb'], ends: ['', '<'], plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 0, side: 0 }], role: 'small', dots: 1 },
  // The photo at the bottom wants two otters and a rabbit; the two lower tunnels are one long way round.
  { id: 175, place: 'feast', rows: ['ttt.', '.oor', '.orr'], bends: ['', 'right', ''], photos: ['', '', 'oor'], plan: [{ way: 0, side: 0 }, { way: 1, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 0 }, { way: 1, side: 1 }], role: 'think', dots: 2 },
  // Four steps for the party, and at the foot the toads go round the bend.
  { id: 176, place: 'feast', rows: ['.roo', 'trr.', '.ott', '.ttt'], bends: ['', '', 'right', ''], plan: [{ way: 0, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // Two toads wait outside, and the lowest tunnel has only one way in.
  { id: 177, place: 'feast', rows: ['.hhp', 'srt.', '.rrh'], out: 'tt', ends: ['', '', '<'], plan: [{ way: 1, side: 1, who: 0 }, { way: 1, side: 1, who: 1 }, { way: 2, side: 1, who: 1 }, { way: 2, side: 1, who: 1 }, { way: 2, side: 1, who: 1 }, { way: 0, side: 0, who: 1 }], role: 'think', dots: 2 },
  // Four families on a wavy hill, and only one tunnel has a photo.
  { id: 178, place: 'feast', rows: ['bmm.', '.hmr', '.brh', 'hrb.'], photos: ['', '', 'bbr', ''], plan: [{ way: 0, side: 1 }, { way: 2, side: 0 }, { way: 0, side: 0 }], role: 'easy', dots: 1 },
  // The big sleepover: nobody shares with their own family, and the top two tunnels are one long way round.
  { id: 179, place: 'feast', rows: ['oor.', 'rro.', '.brb', '.bob'], bends: ['right', '', '', ''], mixed: true, plan: [{ way: 0, side: 0 }, { way: 2, side: 0 }, { way: 0, side: 1 }, { way: 0, side: 1 }, { way: 1, side: 0 }, { way: 0, side: 0 }], role: 'peak', dots: 3 },
  // Four names, four families, and the badger asleep among the rabbits.
  { id: 180, place: 'feast', rows: ['.ttt', 'rmm.', '.rr#', 'ooo.'], signs: 'trmo', plan: [{ way: 1, side: 0 }, { way: 1, side: 0 }, { way: 2, side: 1 }, { way: 1, side: 1 }, { way: 2, side: 1 }, { way: 1, side: 1 }], role: 'feast', dots: 1, excuse: 'one push more than a feast has, but four name signs say who lives where, so nobody goes wrong' },
];
