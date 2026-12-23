/**
 * @file Who is who in a picture: a shape of its own for every animal, so that it reads in grey too,
 * and its letter of the level data on the belly.
 */
import { circle, ellipse, INK, line, rect, shape, text } from './svg.js';

const edge = `stroke="${INK}" stroke-width="0.035"`;
const body = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ fill) => ellipse(x, y + 0.06, 0.3, 0.3, `fill="${fill}" ${edge}`);

/** @type {Record<string, (x: number, y: number) => string>} */
const WHO = {
  // rabbit: two long ears
  r: (x, y) => ellipse(x - 0.11, y - 0.3, 0.07, 0.22, `fill="#e8c9a8" ${edge}`) + ellipse(x + 0.11, y - 0.3, 0.07, 0.22, `fill="#e8c9a8" ${edge}`) + body(x, y, '#e8c9a8'),
  // mole: a pointed nose
  m: (x, y) => body(x, y, '#8a8592') + shape([[x - 0.1, y - 0.18], [x, y - 0.42], [x + 0.1, y - 0.18]], `fill="#f29bab" ${edge}`),
  // hedgehog: a row of spikes
  h: (x, y) => shape([[x - 0.34, y + 0.04], [x - 0.36, y - 0.22], [x - 0.18, y - 0.18], [x - 0.12, y - 0.42], [x, y - 0.24], [x + 0.12, y - 0.42], [x + 0.18, y - 0.18], [x + 0.36, y - 0.22], [x + 0.34, y + 0.04]], `fill="#a8774c" ${edge}`) + body(x, y, '#d9ae7c'),
  // toad: two eyes on top
  t: (x, y) => circle(x - 0.17, y - 0.22, 0.12, `fill="#9bc25a" ${edge}`) + circle(x + 0.17, y - 0.22, 0.12, `fill="#9bc25a" ${edge}`) + rect(x - 0.34, y - 0.18, 0.68, 0.5, `rx="0.2" fill="#9bc25a" ${edge}`),
  // otter: small round ears and whiskers
  o: (x, y) => circle(x - 0.24, y - 0.16, 0.08, `fill="#9a6a45" ${edge}`) + circle(x + 0.24, y - 0.16, 0.08, `fill="#9a6a45" ${edge}`) + body(x, y, '#9a6a45')
    + line([[x - 0.4, y - 0.02], [x - 0.22, y + 0.02]], edge) + line([[x + 0.4, y - 0.02], [x + 0.22, y + 0.02]], edge),
  // shelduck: a beak to the side
  d: (x, y) => body(x, y, '#fbf6ee') + shape([[x + 0.24, y - 0.14], [x + 0.46, y - 0.04], [x + 0.24, y + 0.06]], `fill="#e4572e" ${edge}`) + circle(x, y - 0.24, 0.13, `fill="#2f6b4f" ${edge}`),
  // bat: two wings
  b: (x, y) => shape([[x - 0.46, y - 0.22], [x - 0.2, y - 0.08], [x - 0.3, y + 0.22]], `fill="#6a4c7d" ${edge}`) + shape([[x + 0.46, y - 0.22], [x + 0.2, y - 0.08], [x + 0.3, y + 0.22]], `fill="#6a4c7d" ${edge}`) + body(x, y, '#b59ac6'),
  // Pip: a pointed cap
  p: (x, y) => shape([[x - 0.24, y - 0.14], [x + 0.06, y - 0.5], [x + 0.24, y - 0.14]], `fill="#ffc62e" ${edge}`) + body(x, y, '#ff8a3d'),
  // squirrel: a tail that curls over
  s: (x, y) => line([[x + 0.24, y + 0.2], [x + 0.42, y - 0.06], [x + 0.34, y - 0.32], [x + 0.14, y - 0.34]], 'stroke="#c1502e" stroke-width="0.13"') + body(x, y, '#e07a4f'),
  // mouse: two big ears
  '*': (x, y) => circle(x - 0.22, y - 0.2, 0.15, `fill="#f7c6d0" ${edge}`) + circle(x + 0.22, y - 0.2, 0.15, `fill="#f7c6d0" ${edge}`) + body(x, y, '#c9c9d1'),
  // badger: a square with stripes
  '#': (x, y) => rect(x - 0.36, y - 0.3, 0.72, 0.66, `rx="0.1" fill="#f4f1ea" ${edge}`) + rect(x - 0.2, y - 0.3, 0.1, 0.4, `fill="${INK}"`) + rect(x + 0.1, y - 0.3, 0.1, 0.4, `fill="${INK}"`),
};

/** A little one, with a capital letter, is drawn smaller. */
export function animal(/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ letter) {
  const small = letter !== letter.toLowerCase();
  const drawn = (WHO[letter.toLowerCase()] ?? WHO.p)(x, y) + text(x, y + 0.25, 0.24, letter, `fill="${INK}" font-weight="bold"`);
  return small ? `<g transform="translate(${x} ${y + 0.1}) scale(0.66) translate(${-x} ${-y})">${drawn}</g>` : drawn;
}
