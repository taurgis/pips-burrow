/** Hills as a child could make them, at random but the same every time, for the tests of an own hill. */
import { emptyHill, extraOf, familiesIn, moveIn, putExtra, ready, resize, tunnels } from '../../src/core/own-hill.js';
import { FAMILIES } from '../../src/shared/hill.js';

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Made the way a child makes one: tunnels, taps on their ends, families in, one extra or none. */
export function madeUp(random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  for (;;) {
    let hill = emptyHill('meadow');
    for (let n = pick([0, 1, 2]); n > 0; n -= 1) hill = tunnels(hill, 1);
    for (let n = Math.floor(random() * 10); n > 0; n -= 1) hill = resize(hill, Math.floor(random() * hill.rows.length), pick([0, 1]));
    const extra = pick([null, null, 'shaft', 'mouse', 'badger']);
    const at = () => [Math.floor(random() * hill.rows.length), Math.floor(random() * 4)];
    if (extra && random() < 0.5) hill = putExtra(hill, extra, ...at());
    hill.rows.forEach((_, r) => { hill = moveIn(hill, r, pick(FAMILIES)); });
    if (extra && extraOf(hill) !== extra) hill = putExtra(hill, extra, ...at());
    if (ready(hill) && familiesIn(hill).length >= 2) return hill;
  }
}

/** Shakes all the way, without a clock. */
export function shaken(createShake, hill, times, seed) {
  const shake = createShake(hill, times, seed);
  while (!shake.run(50)) { /* goes on */ }
  return shake.result;
}
