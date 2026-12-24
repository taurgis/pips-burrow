/**
 * @file Drawings of the maker: a small face for each animal that can move in, told apart by its
 * outline alone, and the signs on the buttons. SVG, from `-24` to `24`.
 */

const NS = 'http://www.w3.org/2000/svg';
const INK = '#26353f';

const node = (name, attributes) => {
  const made = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, String(value));
  return made;
};

/** An oval with the dark line round it, turned by `tilt` degrees. */
const oval = (cx, cy, rx, ry, fill, tilt = 0) => node('ellipse', {
  cx, cy, rx, ry, fill, stroke: INK, 'stroke-width': 2, transform: `rotate(${tilt} ${cx} ${cy})`,
});
/** One without. */
const dot = (cx, cy, rx, ry, fill) => node('ellipse', { cx, cy, rx, ry, fill });
const shape = (d, fill, width = 2) => node('path', { d, fill, stroke: INK, 'stroke-width': width, 'stroke-linejoin': 'round' });
const eyes = (dx, y, r = 2.2) => [-dx, dx].map((x) => dot(x, y, r, r * 1.2, INK));

/** Each animal as parts from the back to the front. */
const FACES = {
  rabbit: () => [
    oval(-6, -13, 4.5, 11, '#c9a27e', -8), oval(6, -13, 4.5, 11, '#c9a27e', 8),
    dot(-6, -13, 1.8, 7, '#f2b8b5'), dot(6, -13, 1.8, 7, '#f2b8b5'),
    oval(0, 7, 14, 13, '#c9a27e'), ...eyes(6, 4), dot(0, 10, 3, 2.2, '#e98a8a'),
  ],
  mole: () => [
    oval(0, 1, 18, 17, '#5b5a63'), oval(0, 9, 7, 8, '#f2a7a0'), dot(-2.5, 9, 1.2, 1.6, INK), dot(2.5, 9, 1.2, 1.6, INK),
    ...eyes(8, -4, 1.3), oval(-15, 15, 6, 4.5, '#f2a7a0', 25), oval(15, 15, 6, 4.5, '#f2a7a0', -25),
  ],
  hedgehog: () => [
    shape('M-22 10-18 2-22-4-15-6-17-15-9-13-7-21 0-15 7-21 9-13 17-15 15-6 22-4 18 2 22 10 14 13-14 13Z', '#7a5a43'),
    oval(0, 8, 12, 11, '#f0d9b5'), ...eyes(5, 5), oval(0, 13, 3.4, 3, INK),
  ],
  toad: () => [
    oval(0, 6, 20, 13, '#8fae4c'), oval(-10, -7, 7.5, 7.5, '#8fae4c'), oval(10, -7, 7.5, 7.5, '#8fae4c'),
    ...eyes(10, -7, 3), shape('M-11 8Q0 15 11 8', 'none'), dot(-13, 4, 2, 1.6, '#6c8a34'), dot(13, 11, 2.4, 2, '#6c8a34'),
  ],
  otter: () => [
    oval(-13, -10, 4.5, 4.5, '#8a5f43'), oval(13, -10, 4.5, 4.5, '#8a5f43'), oval(0, 2, 18, 15, '#8a5f43'),
    oval(0, 9, 11, 8, '#f0d9b5'), ...eyes(7, -2), dot(0, 5, 3.6, 2.6, INK),
    shape('M-9 9-19 7M-9 11-18 13M9 9 19 7M9 11 18 13', 'none', 1.2),
  ],
  shelduck: () => [
    oval(-2, -4, 15, 15, '#2f6b4f'), shape('M8-2Q14-8 17-2 24-1 22 6 15 10 7 6Z', '#e2483d'),
    dot(1, -7, 2.6, 2.8, '#fffbf1'), dot(1.6, -7, 1.6, 1.8, INK), shape('M-14 10Q-2 22 12 12L8 20-10 20Z', '#fffbf1'),
  ],
  bat: () => [
    shape('M-8 4-22-4-21 6-16 3-14 10-8 8ZM8 4 22-4 21 6 16 3 14 10 8 8Z', '#6b5670'),
    shape('M-12 0-12-20-3-9ZM12 0 12-20 3-9Z', '#6b5670'), oval(0, 4, 12, 12, '#6b5670'),
    ...eyes(5, 2), shape('M-4 9-2 13 0 9 2 13 4 9', '#fffbf1', 1),
  ],
  mouse: () => [
    oval(-12, -9, 9, 9, '#b9b3ae'), oval(12, -9, 9, 9, '#b9b3ae'), dot(-12, -9, 5, 5, '#f2b8b5'), dot(12, -9, 5, 5, '#f2b8b5'),
    shape('M-12 0Q0-10 12 0 6 14 0 18-6 14-12 0Z', '#b9b3ae'), ...eyes(5, 3), dot(0, 16, 2.8, 2.4, '#e98a8a'),
  ],
  badger: () => [
    oval(-12, -12, 5, 5, '#3b3b42'), oval(12, -12, 5, 5, '#3b3b42'),
    shape('M-17-4Q0-20 17-4 14 12 0 20-14 12-17-4Z', '#fffbf1'),
    shape('M-12-10-3-12-5 3-11 8-15-2Z', '#3b3b42', 1), shape('M12-10 3-12 5 3 11 8 15-2Z', '#3b3b42', 1),
    ...eyes(8, -1, 1.8), dot(0, 17, 3.6, 2.8, INK),
  ],
  shaft: () => [
    shape('M-12-22V22M12-22V22', 'none', 4), shape('M-12-14H12M-12-4H12M-12 6H12M-12 16H12', 'none', 3.4),
  ],
};

/** @param {keyof typeof FACES} kind @param {string} [className] */
export function face(kind, className = 'make-face') {
  const svg = node('svg', { viewBox: '-24 -24 48 48', class: className, 'aria-hidden': 'true' });
  svg.append(...FACES[kind]());
  return svg;
}

const SIGNS = {
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
  back: 'M19 12H5M11 5l-7 7 7 7',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
  shake: 'M6 19h12M7 19a5 6 0 0 1 10 0M3 9l2 2-2 2M21 9l-2 2 2 2M9 6l1 2M15 6l-1 2M12 4v3',
  play: 'M8 4.5 20 12 8 19.5Z',
  place: 'M3 18h18M4 18c2-6 5-8 8-8s6 2 8 8M17 4a2.4 2.4 0 1 0 .1 0',
  addTunnel: 'M3 7h11M3 17h11M18 9v6M15 12h6',
  removeTunnel: 'M3 7h11M3 17h11M15 12h6',
  hand: 'M9 12V5a2 2 0 0 1 4 0v6l5 1a2 2 0 0 1 2 2l-1 6a3 3 0 0 1-3 2h-5a3 3 0 0 1-2-1l-5-6c-1-2 1-3 2-2z',
};

/** @param {keyof typeof SIGNS} name */
export function sign(name, className = 'make-sign') {
  const svg = node('svg', { viewBox: '0 0 24 24', class: `${className} make-sign--${name}`, 'aria-hidden': 'true' });
  svg.append(node('path', { d: SIGNS[name] }));
  return svg;
}

/** Each place in two colours: the sky behind it and its hill. */
const PLACES = {
  meadow: ['#bfe4f2', '#7cbc52'], patch: ['#cfeac9', '#a5824f'], roots: ['#e8d8c0', '#8a6a45'],
  stream: ['#c6e6ef', '#5fa88a'], autumn: ['#f6dcb4', '#c8752f'], evening: ['#c9b6e4', '#56734f'], feast: ['#33416b', '#4c7a5a'],
};

/** A small picture of a hill: its place, and in it a face for every place that is lived in.
 *  @param {import('../../contracts.js').OwnHill} hill @param {(letter: string) => keyof typeof FACES | null} kindOf */
export function picture(hill, kindOf) {
  const [sky, grass] = PLACES[hill.place] ?? PLACES.meadow;
  const tall = hill.rows.length * 16 + 14;
  const svg = node('svg', { viewBox: `0 0 88 ${tall}`, class: 'make-picture', 'aria-hidden': 'true' });
  svg.append(node('rect', { x: 0, y: 0, width: 88, height: tall, rx: 8, fill: sky }));
  svg.append(shape(`M4 ${tall - 3}V20Q10 3 44 3T84 20V${tall - 3}Z`, grass, 1.6));
  hill.rows.forEach((row, r) => [...row].forEach((letter, x) => {
    if (letter === '.') return;
    const [cx, cy] = [20 + x * 16, 16 + r * 16];
    svg.append(node('circle', { cx, cy, r: 7.4, fill: '#5d3b26' }));
    const kind = kindOf(letter);
    if (!kind) return;
    const small = face(kind, 'make-small');
    for (const [key, value] of Object.entries({ x: cx - 7, y: cy - 7, width: 14, height: 14 })) small.setAttribute(key, String(value));
    svg.append(small);
  }));
  return svg;
}
