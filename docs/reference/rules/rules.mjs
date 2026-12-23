/**
 * The rules of Pip's Burrow, exact and small. No DOM, no Three.js, no chance.
 * A level has the form of `src/contracts.js`. A state is `{ in: string, out: string }`: one letter for
 * each place in the hill, in the order of `placesOf`, and who stands outside, one or two letters.
 */
export const PIP = 'p'; export const FRIEND = 's'; export const MOUSE = '*'; export const BADGER = '#';
/** The families. A capital is the little one of that family. */
export const FAMILIES = 'rmhtdob';
export const familyOf = (who) => (FAMILIES.includes(who.toLowerCase()) ? who.toLowerCase() : null);

/** Everything that follows from the level alone: places, ways to push, and what has to be right in the end. */
export function read(level) {
  const at = {}; const places = []; const rows = level.rows.map((text, r) => [...text].flatMap((c, x) => { if (c === '.') return []; at[`${r},${x}`] = places.length; places.push([r, x]); return [at[`${r},${x}`]]; }));
  // Tunnels, with the bends taken together: from the first mouth on, there and back.
  const ways = []; let r = 0;
  while (r < rows.length) {
    const kinds = []; const from = r; while (level.bends?.[r]) { kinds.push(level.bends[r]); r++; }
    if (!kinds.length) { ways.push({ kind: 'row', cells: rows[from], ends: level.ends?.[from] || '' }); r++; continue; }
    // The first row runs towards its bend, the next one back.
    let right = kinds[0] === 'right'; const cells = []; const start = right ? 'left' : 'right';
    for (let k = from; k <= r; k++) { cells.push(...(right ? rows[k] : [...rows[k]].reverse())); right = !right; }
    ways.push({ kind: 'bend', cells, rows: [from, r], mouths: [start, right ? 'left' : 'right'], ends: '' }); r++;
  }
  for (const x of level.shafts ?? []) ways.push({ kind: 'shaft', x, cells: rows.map((_, k) => at[`${k},${x}`]).filter((i) => i !== undefined), ends: '' });
  let homes = rows.map((cells, k) => ({ cells, sign: level.signs?.[k] && level.signs[k] !== '.' ? level.signs[k] : null }));
  if (level.rooms) { homes = []; for (let k = 0; k < rows.length; k += 2) { const half = rows[k].length / 2; const two = [rows[k], rows[k + 1] ?? []]; for (const s of [0, 1]) homes.push({ cells: two.flatMap((c) => c.slice(s * half, (s + 1) * half)), sign: null }); } }
  const bed = level.bed ? at[level.bed.join()] : null;
  return { level, places, rows, ways, homes, bed, n: places.length };
}
export const start = (level) => ({ in: level.rows.join('').replaceAll('.', ''), out: level.out ?? PIP });
/** Two hills are the same when the same kinds are in the same places. Outside, order counts only in a queue. */
export const keyOf = (hill, s) => `${s.in}/${hill.level.queue || s.out.length < 2 ? s.out : [...s.out].sort().join('')}`;

/** Push who stands outside (`who`: 0 or 1, in the order of `out`) into a way. side 0: at the first mouth. Null: it cannot. */
export function push(hill, s, { way, side, who = 0 }) {
  const { cells, ends } = hill.ways[way]; if ((ends === '>' && side) || (ends === '<' && !side)) return null; if (hill.level.queue && who) return null;
  const q = side ? [...cells].reverse() : cells; const last = s.in[q.at(-1)]; if (last === BADGER) return null;
  const c = [...s.in]; for (let i = q.length - 1; i > 0; i--) c[q[i]] = s.in[q[i - 1]]; c[q[0]] = s.out[who];
  const out = hill.level.queue ? s.out.slice(1) + last : s.out.slice(0, who) + last + s.out.slice(who + 1);
  return { in: c.join(''), out };
}
export function moves(hill, s) { const o = []; const n = hill.level.queue ? 1 : s.out.length; for (let who = 0; who < n; who++) for (let way = 0; way < hill.ways.length; way++) for (const side of [0, 1]) { const t = push(hill, s, { way, side, who }); if (t) o.push({ way, side, who, state: t }); } return o; }

/** Is this home right? One family, or all of them different, or exactly as in the photo. */
export function homeDone(hill, s, h) {
  const { level } = hill; const home = hill.homes[h]; const who = home.cells.map((i) => s.in[i]);
  if (level.photos) return !level.photos[h] || level.photos[h] === who.join('');
  if (level.nests && !(who[who.length >> 1] !== who[who.length >> 1].toLowerCase())) return false;
  const seen = new Set(); let n = 0;
  for (let k = 0; k < who.length; k++) { const w = who[k]; if (w === MOUSE || w === BADGER) continue; if (w === PIP && home.cells[k] === hill.bed) continue; const f = familyOf(w); if (!f) return false; seen.add(f); n++; }
  if (level.mixed) return seen.size === n;
  return seen.size <= 1 && (!home.sign || !seen.size || seen.has(home.sign));
}
export function won(hill, s) {
  if (hill.bed !== null) { if (s.in[hill.bed] !== PIP) return false; } else if (![...s.out].every((w) => w === PIP || w === FRIEND)) return false;
  return hill.homes.every((_, h) => homeDone(hill, s, h));
}
