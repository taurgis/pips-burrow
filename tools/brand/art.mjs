/**
 * @file The drawing of the game: Pip looking out of a round hole with a mole
 * popping up beside him, the name and the colours. The series rule is Pip's face
 * from the front plus the one thing of this game, on one flat colour. Change it
 * here and run `npm run images`: that redraws the icons, the launch images and
 * the drawings in index.html (loading screen, name on the start screen, map,
 * error screens).
 *
 * Head and scarf are Pip's Pocket Forts' own (`pip-fox` in its index.html, MIT,
 * same author), so that he is the same fox in every game.
 */

import { INK } from '../../src/shared/colors.js';
import { HOLE_AT, MAIN, NAME_WIDTH, TOP } from './name.mjs';

/** The one flat colour behind the icon: sunflower yellow, which no other Pip game uses. */
export const GROUND = '#ffc53d';
/** Earth thrown up around a hole, its darker crumbs, and the dark inside. */
const SOIL = '#b06f45';
const SOIL_DARK = '#8a5a3b';
const HOLE = '#4a2f22';
/** The mole of the board (render/figures/mole.js), a shade lighter against the dark. */
const FUR = '#5a62b8';
const PALE = '#9aa0dd';
const PINK = '#ffa7b5';
const NOSE = '#ff6f91';
const SUN = '#ffc53d';
const CREAM = '#fffbf1';

/** Pip from the front, in a field of 120 by 120 with his ears at the top. */
const HEAD = [
  `<path d="M28 42 25 12l24 17m43 13L95 12 71 29" fill="#e87b3c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  `<path d="m30 25 3 14 10-8zm60 0-3 14-10-8z" fill="${INK}"/>`,
  `<path d="M27 47c0-19 15-29 33-29s33 10 33 29v15c0 20-15 31-33 31S27 82 27 62z" fill="#f29a4a" stroke="${INK}" stroke-width="4"/>`,
  '<path d="M30 60c8-2 15-8 19-17 4 8 9 12 14 12s10-4 14-12c4 9 11 15 17 17 0 18-11 29-29 29S30 78 30 60z" fill="#fff3d6"/>',
  `<circle cx="45" cy="52" r="4.5" fill="${INK}"/><circle cx="75" cy="52" r="4.5" fill="${INK}"/>`,
  '<circle cx="46.5" cy="50.5" r="1.4" fill="#fff"/><circle cx="76.5" cy="50.5" r="1.4" fill="#fff"/>',
  `<path d="m54 68 6-4 6 4-6 5z" fill="${INK}"/>`,
  `<path d="M60 73v4m0 0c-4 5-9 4-11 1m11-1c4 5 9 4 11 1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  `<path d="M72 95 97 97 90 103 96 110 77 109z" fill="#19b8d0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  `<path d="M39 91c12 7 30 7 42 0l4 10c-15 9-35 9-50 0z" fill="#19b8d0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
];

/** A mole from the front, round 0 0: head and shoulders, 68 wide and 66 high. */
const MOLE = [
  `<path d="M-32 30c-2-38 12-60 32-60s34 22 32 60c-16 8-48 8-64 0z" fill="${FUR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  `<ellipse cx="0" cy="8" rx="17" ry="14" fill="${PALE}"/>`,
  `<ellipse cx="0" cy="3" rx="11.5" ry="9" fill="${NOSE}" stroke="${INK}" stroke-width="3"/>`,
  `<circle cx="-12" cy="-12" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="12" cy="-12" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`,
  `<circle cx="-11" cy="-11.5" r="3.6" fill="${INK}"/><circle cx="11" cy="-11.5" r="3.6" fill="${INK}"/>`,
  `<path d="M-8 18q8 6 16 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
];
/** His two big digging hands, which lie over whatever he looks out of. */
const HANDS = [
  `<g fill="${PINK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round">`,
  '  <path d="M-38 30c-2-10 4-16 12-16s14 6 12 16q-3 5-6 0-3 6-6 0-3 6-6 0-3 5-6 0z"/>',
  '  <path d="M38 30c2-10-4-16-12-16s-14 6-12 16q3 5 6 0 3 6 6 0 3 6 6 0 3 5 6 0z"/>',
  '</g>',
];

/** The uneven ring of earth round the hole of the icon, about 52 62. */
const RIM = 'M52-10c10-1 16 4 20 8 9-3 20 1 23 11 11 0 20 8 19 19 9 4 13 15 8 24 7 7 7 19-1 26 4 10-1 20-11 23 0 11-8 19-19 18-4 9-15 14-24 9-7 7-19 8-26 1-10 4-20-1-23-10-11 1-20-7-20-18-9-4-14-14-9-24-7-7-7-19 1-25-4-10 1-20 10-23-1-11 7-20 18-20 4-9 14-13 23-9 3-6 6-9 11-10z';

const crumb = ([x, y, r, fill]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;

/** Pip in his hole, with the mole beside him, around Pip's field. */
const EMBLEM = [
  `<path d="${RIM}" fill="${SOIL}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
  `<circle cx="52" cy="62" r="56" fill="${HOLE}" stroke="${INK}" stroke-width="5"/>`,
  '<g transform="translate(49 58) scale(1.02) translate(-60 -61)">',
  ...HEAD.map((line) => `  ${line}`),
  '</g>',
  '<g transform="translate(106 98) scale(1.1)">',
  ...[...MOLE, ...HANDS].map((line) => `  ${line}`),
  '</g>',
  ...[[-16, 108, 5.5, SOIL], [-6, 126, 3.5, SOIL_DARK], [124, 6, 5, SOIL]].map(crumb),
];

/** Cream letters with ink behind them, for the earth and for every sky. */
const letters = (d) =>
  `<path fill="${CREAM}" stroke="${INK}" stroke-width="14" stroke-linejoin="round" paint-order="stroke" d="${d}"/>`;

/**
 * The name with the yellow line of the series under it. The O is a hole with the
 * mole looking out of it: a cream ring as thick as a letter, dark inside.
 */
const NAME = [
  letters(TOP),
  `<rect x="0" y="238" width="${NAME_WIDTH}" height="22" rx="11" fill="${SUN}"/>`,
  letters(MAIN),
  `<g transform="translate(${HOLE_AT.x} ${HOLE_AT.y})">`,
  `  <circle r="72" fill="${CREAM}" stroke="${INK}" stroke-width="14" paint-order="stroke"/>`,
  `  <circle r="50" fill="${HOLE}" stroke="${INK}" stroke-width="7"/>`,
  '  <clipPath id="pip-hole"><circle r="46.5"/></clipPath>',
  '  <g clip-path="url(#pip-hole)">',
  '    <g transform="translate(0 14) scale(1.18)">',
  ...MOLE.map((line) => `      ${line}`),
  '    </g>',
  '  </g>',
  '  <g transform="translate(0 14) scale(1.18)">',
  ...HANDS.map((line) => `    ${line}`),
  '  </g>',
  '</g>',
];

/** What each drawing fills; the screens use the same numbers. */
export const BOXES = {
  pip: '-27 -16 188 158',
  name: `-10 -14 ${NAME_WIDTH + 20} 284`,
};

/**
 * Where the drawing stands in an icon: the size of one unit and the point in the
 * middle. A maskable icon keeps both animals inside the circle that every
 * launcher keeps (four fifths of the width), so it is smaller.
 */
const ICON = { scale: 2.8, x: 65, y: 63 };
const MASKABLE = { scale: 2.1, x: 72, y: 70 };

/** The square icon, 512 wide. @param {{ rounded?: boolean, maskable?: boolean }} [look] */
export function iconSvg({ rounded = false, maskable = false } = {}) {
  const { scale, x, y } = maskable ? MASKABLE : ICON;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
    `  <rect width="512" height="512"${rounded ? ' rx="112"' : ''} fill="${GROUND}"/>`,
    `  <g transform="translate(256 256) scale(${scale}) translate(${-x} ${-y})">`,
    ...EMBLEM.map((line) => `    ${line}`),
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}

/** The drawings as index.html holds them, once, for every screen to use. */
export function drawings() {
  const group = (id, lines) => [`      <g id="${id}">`, ...lines.map((line) => `        ${line}`), '      </g>'];
  return [
    '  <svg width="0" height="0" style="position:absolute" aria-hidden="true">',
    '    <defs>',
    ...group('pip-emblem', EMBLEM),
    ...group('pip-name', NAME),
    '    </defs>',
    '  </svg>',
  ].join('\n');
}

/** Screens of iPhones and iPads: width and height in points, upright, and pixels per point. */
const DEVICES = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3],
  [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [420, 912, 3], [440, 956, 3],
  // iPhone Duo, closed and open.
  [466, 678, 3], [669, 951, 3],
  [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [834, 1112, 2], [820, 1180, 2], [834, 1194, 2],
  [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2],
];

/** Each device upright and on its side, because a child often holds an iPad sideways. */
export const LAUNCH = DEVICES.flatMap(([width, height, ratio]) => ['portrait', 'landscape'].map((orientation) => {
  const [w, h] = orientation === 'portrait' ? [width, height] : [height, width];
  return { width, height, ratio, orientation, view: { width: w, height: h }, file: `splash/splash-${w * ratio}x${h * ratio}.png` };
}));

/** iOS shows a launch image only if one of these fits the device exactly. */
const launchLinks = () => LAUNCH.map(({ width, height, ratio, orientation, file }) =>
  `  <link rel="apple-touch-startup-image" href="./${file}" media="(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${orientation})">`,
).join('\n');

/** Put `text` between the lines `<!-- name -->` and `<!-- /name -->`. */
function between(html, name, text) {
  const pattern = new RegExp(`(<!-- ${name} -->\\n)(?:[\\s\\S]*?\\n)??([ \\t]*<!-- /${name} -->)`);
  if (!pattern.test(html)) throw new Error(`index.html: the ${name} marks are missing`);
  return html.replace(pattern, (_, open, close) => `${open}${text}\n${close}`);
}

export const withDrawings = (html) => between(between(html, 'launch-images', launchLinks()), 'drawings', drawings());
