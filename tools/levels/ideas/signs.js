/** @file Name signs: a home is only right for the family of its sign. */
import { FAMILIES, familyOfLetter, readLevel } from '../../../src/shared/hill.js';
import { solvedHills } from '../ways.js';
import { pick, shuffled, without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const signs = {
  name: 'signs',
  from: 11,
  uses: (level) => !!level.signs && /[^.]/.test(level.signs),
  without: (level) => [without(level, 'signs')],
  // in an easy place it is enough that the signs say which of two families lives where
  easy(hill) {
    const bare = readLevel(without(hill.level, 'signs'));
    const solved = solvedHills(bare);
    if (!solved) return false;
    return [...solved.values()].some((code) => hill.homes.some((home, h) => {
      if (!home.sign) return false;
      return home.spots.some((spot) => (familyOfLetter(code[spot]) ?? home.sign) !== home.sign) && !bare.homes[h].sign;
    }));
  },
  phase: 'sign',
  put(bench, R) {
    const families = bench.homes.map((home) => [...new Set(home.map((who) => familyOfLetter(who)).filter(Boolean))]);
    const rows = families.map((list, h) => (list.length === 1 ? h : -1)).filter((h) => h >= 0);
    if (!rows.length) return false;
    const signed = new Set(shuffled(rows, R).slice(0, pick([1, 2, rows.length, rows.length], R)));
    bench.signs = bench.homes.map((_, h) => (signed.has(h) ? 'rmhtodb'[FAMILIES.indexOf(families[h][0])] : '.')).join('');
    return true;
  },
  draw(hill, geo) {
    return hill.homes.map((home, h) => (home.sign ? geo.sign(h, hill.level.signs[h]) : '')).join('');
  },
};
