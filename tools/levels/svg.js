/** @file Small SVG parts, in places of a tunnel: x to the right, y down. */

export const INK = '#2b2118';
export const RED = '#c8102e';
const n = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;
const xml = (/** @type {string} */ words) => String(words).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const list = (/** @type {[number, number][]} */ points) => points.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

export const circle = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ look) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${look}/>`;
export const ellipse = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {string} */ look) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${look}/>`;
export const rect = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ look) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ${look}/>`;
export const line = (/** @type {[number, number][]} */ points, /** @type {string} */ look) =>
  `<polyline points="${list(points)}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${look}/>`;
export const shape = (/** @type {[number, number][]} */ points, /** @type {string} */ look) => `<polygon points="${list(points)}" stroke-linejoin="round" ${look}/>`;
export const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size, /** @type {string} */ words, look = `fill="${INK}"`) =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${size}" text-anchor="middle" font-family="sans-serif" ${look}>${xml(words)}</text>`;
