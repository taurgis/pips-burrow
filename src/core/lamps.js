/**
 * @file Which homes show that they are right (docs/design.md section 3). A home can be tidy and still
 * be the wrong place: the sign of its family hangs elsewhere, its family does not fit here for good,
 * or the photo wants them somewhere else. So its lamps go on only when everybody in it can stay: some
 * solved hill has just these animals here.
 */

import { BADGER, FAMILIES, FRIEND, MOUSE, PIP, familyOfLetter, isLittle } from '../shared/hill.js';
import { codeRight, codeWon } from './homes.js';
import { codeOf, factsOf, pushed } from './push.js';
import { peek } from './rules.js';

/** @typedef {import('../contracts.js').Hill} Hill */
/** @typedef {import('../contracts.js').State} State */
/** @typedef {import('../contracts.js').Push} Push */
/** @typedef {import('../contracts.js').Peek} Peek */

/** A free tunnel of a photo level asks nothing, so it says nothing until the level is solved. */
const asked = (/** @type {Hill} */ hill, /** @type {number} */ h) => !hill.level.photos || !!hill.level.photos[h];

/** Where the badger can still get to: he never comes out, so he only ever moves on along a way. */
function badgerSpots(/** @type {Hill} */ hill, /** @type {string} */ code) {
  const spots = new Set([...code].flatMap((letter, i) => (letter === BADGER ? [i] : [])));
  for (const spot of spots) {
    hill.ways.forEach((way, w) => factsOf(hill).lines[w].forEach((line, side) => {
      const at = line.indexOf(spot);
      if (way.open[side] && at >= 0) for (const next of line.slice(at + 1)) spots.add(next);
    }));
  }
  return spots;
}

/** May this one be in home `h` of a solved hill, beside those that are there already? */
function fits(/** @type {Hill} */ hill, /** @type {string} */ letter, /** @type {string[]} */ there, /** @type {number} */ h,
  /** @type {Set<number>} */ badger) {
  const { level, bed } = hill;
  const { spots, sign } = hill.homes[h];
  if (letter === MOUSE) return true;
  if (letter === BADGER) return spots.some((spot) => badger.has(spot));
  if (letter === PIP) return bed !== null && spots.includes(bed) && !there.includes(PIP);
  const family = familyOfLetter(letter);
  if (!family) return false;
  const others = there.map(familyOfLetter).filter(Boolean);
  if (level.mixed) return !others.includes(family);
  return (!sign || sign === family) && others.every((other) => other === family);
}

/**
 * Whether the others can be sorted into the homes `rest`, from `left` (how many of each letter are
 * still to go), so that each of them is right.
 */
function sorted(/** @type {Hill} */ hill, /** @type {Record<string, number>} */ left, /** @type {number[]} */ rest,
  /** @type {Set<number>} */ badger) {
  const { level, bed } = hill;
  const [h, ...after] = rest;
  // Who is left over stands outside: never the badger, and Pip is in his bed by now.
  if (h === undefined) return !left[BADGER] && !left[PIP];
  const { spots } = hill.homes[h];
  const photo = level.photos?.[h];
  // Only free tunnels are left (they come last): whoever is left fills them.
  if (level.photos && !photo) {
    return !left[BADGER] || rest.some((home) => hill.homes[home].spots.some((spot) => badger.has(spot)));
  }
  const kinds = Object.keys(left);
  /** @type {string[]} */
  const there = [];

  const done = () => {
    if (level.nests && !there.some(isLittle)) return false;
    if (bed !== null && spots.includes(bed) && !there.includes(PIP)) return false;
    return sorted(hill, left, after, badger);
  };
  const take = (/** @type {string} */ letter) => {
    there.push(letter);
    left[letter] -= 1;
  };
  const putBack = () => { left[/** @type {string} */ (there.pop())] += 1; };

  if (photo) {
    let found = true;
    for (const letter of photo) {
      take(letter);
      if (!(left[letter] >= 0)) found = false;
    }
    found = found && done();
    while (there.length) putBack();
    return found;
  }

  const fill = (/** @type {number} */ from) => {
    if (there.length === spots.length) return done();
    for (let k = from; k < kinds.length; k += 1) {
      const letter = kinds[k];
      if (!left[letter] || !fits(hill, letter, there, h, badger)) continue;
      take(letter);
      const found = fill(k);
      putBack();
      if (found) return true;
    }
    return false;
  };
  return fill(0);
}

/** Letters that a solved hill is made of; anything else is a place still empty in an own hill. */
const KNOWN = new Set([PIP, FRIEND, MOUSE, BADGER, ...'rmhtodb']);

/** @type {WeakMap<Hill, Map<string, boolean>>} */
const answers = new WeakMap();

/** Whether everybody in home `h`, which is right, can be there when the level is solved. */
function canStay(/** @type {Hill} */ hill, /** @type {string} */ code, /** @type {number} */ h) {
  if ([...code].some((letter) => !KNOWN.has(letter.toLowerCase()))) return true;
  const { spots } = hill.homes[h];
  const here = spots.map((spot) => code[spot]);
  const badger = badgerSpots(hill, code);
  const key = `${h}:${[...here].sort().join('')}:${[...badger].sort().join()}`;
  let memo = answers.get(hill);
  if (!memo) answers.set(hill, memo = new Map());
  let answer = memo.get(key);
  if (answer !== undefined) return answer;

  /** @type {Record<string, number>} */
  const left = {};
  for (const letter of code) left[letter] = (left[letter] ?? 0) + 1;
  for (const letter of here) left[letter] -= 1;
  // Without a bed it is Pip who stands outside, with his friend when there are two.
  if (hill.bed === null) {
    for (const letter of code.length - hill.at.length > 1 ? PIP + FRIEND : PIP) left[letter] = (left[letter] ?? 0) - 1;
  }
  const others = hill.homes.map((_, i) => i).filter((i) => i !== h).sort((a, b) => Number(asked(hill, b)) - Number(asked(hill, a)));
  answer = Object.values(left).every((n) => n >= 0) && (hill.bed === null || !spots.includes(hill.bed) || here.includes(PIP))
    && sorted(hill, left, others, badger);
  memo.set(key, answer);
  return answer;
}

/** The homes that the child has been asked about and that can stay as they are. */
const settled = (/** @type {Hill} */ hill, /** @type {string} */ code) => hill.homes.map((_, h) => h)
  .filter((h) => asked(hill, h) && codeRight(hill, code, h) && canStay(hill, code, h));

/** The homes whose lamps are on, by their numbers. All of them once the level is solved. */
export function litHomes(/** @type {Hill} */ hill, /** @type {State} */ state) {
  const code = codeOf(hill, state);
  return codeWon(hill, code) ? hill.homes.map((_, h) => h) : settled(hill, code);
}

/** Which homes settle between two positions, and which are unsettled. */
export function lampChanges(/** @type {Hill} */ hill, /** @type {State} */ before, /** @type {State} */ after) {
  const was = settled(hill, codeOf(hill, before));
  const is = settled(hill, codeOf(hill, after));
  return { closed: is.filter((h) => !was.includes(h)), opened: was.filter((h) => !is.includes(h)) };
}

/** What a push would do, with the homes told as the lamps show them. @returns {Peek} */
export function peekLamps(/** @type {Hill} */ hill, /** @type {State} */ state, /** @type {Push} */ push) {
  const seen = peek(hill, state, push);
  return seen.ok ? { ...seen, ...lampChanges(hill, state, /** @type {State} */ (pushed(hill, state, push))) } : seen;
}
