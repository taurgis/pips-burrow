/** @file The photo: one tunnel, or two, has to look exactly like the picture under it. */
import { shuffled, pick, without } from './kit.js';

/** @type {import('./kit.js').ToolIdea} */
export const photos = {
  name: 'photos',
  from: 71,
  goal: true,
  uses: (level) => !!level.photos,
  without: (level) => [without(level, 'photos')],
  phase: 'sign',
  put(bench, R) {
    // the tunnels of the photo need not hold one family: everybody is dealt anew
    const all = shuffled(bench.spots, R);
    bench.spots.splice(0, all.length, ...all);
    let next = 0;
    const rows = bench.shape.map((row) => {
      const length = row.replaceAll('.', '').length;
      next += length;
      return all.slice(next - length, next).join('');
    });
    const shown = new Set(shuffled(rows.map((_, r) => r), R).slice(0, pick([1, 1, 2], R)));
    bench.photos = rows.map((row, r) => (shown.has(r) ? row : ''));
    return bench.photos.every((photo) => !photo || new Set(photo).size > 1);
  },
  draw: (hill, geo) => hill.homes.map((_, h) => (hill.level.photos[h] ? geo.photo(h, hill.level.photos[h]) : '')).join(''),
};
