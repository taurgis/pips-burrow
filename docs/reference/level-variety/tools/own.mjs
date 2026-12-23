/**
 * An own hill: a family moves into each tunnel, then the hill is shaken. How good a puzzle is that?
 * `shake` starts from the solved hill and only makes pushes, so the result can always be solved.
 * node own.mjs [number of hills]
 */
import { keyOf, moves, read, start, won } from '../../rules/rules.mjs';
import { goals, path } from '../../rules/search.mjs';
import { rng } from '../../rules/graph.mjs';

const AIM = [[3, 4], [4, 5], [5, 7]]; // fewest pushes after one, two and three shakes

/** A hill as a child could make it: 2 to 4 tunnels, 2 to 4 places each, one family a tunnel, at least two families, at most one extra. */
export function madeUp(r) {
  for (;;) { const level = any(r); if (new Set(level.rows.join('').replace(/[.*#]/g, '')).size > 1) return level; }
}
function any(r) {
  const pick = (a) => a[(r() * a.length) | 0];
  const rows = Array.from({ length: pick([2, 3, 4]) }, () => { const f = pick([...'rmhtod']); const n = pick([2, 3, 4]); const at = pick([0, 1, 2].filter((x) => x + n <= 4)); return '.'.repeat(at) + f.repeat(n) + '.'.repeat(4 - at - n); });
  const level = { rows }; const extra = pick(['', '', 'shaft', 'mouse', 'badger']);
  const y = (r() * rows.length) | 0;
  if (extra === 'mouse' || extra === 'badger') { const x = pick([0, 1, 2, 3].filter((c) => rows[y][c] !== '.')); rows[y] = rows[y].slice(0, x) + (extra === 'mouse' ? '*' : '#') + rows[y].slice(x + 1); }
  if (extra === 'shaft') { const c = [0, 1, 2, 3].filter((x) => rows.filter((t) => t[x] !== '.').length > 1); if (c.length) level.shafts = [pick(c)]; }
  return level;
}

/** One place to start from, with Pip outside, for 1, 2 or 3 shakes. Null when nothing was found. */
export function shake(level, times, r) {
  const hill = read(level); const s0 = start(level); const [low, high] = AIM[times - 1]; const ends = goals(hill, s0); let best = null;
  for (let go = 0; go < 60; go++) {
    let s = s0; let last = keyOf(hill, s);
    for (let i = 0; i < 40; i++) {
      const o = moves(hill, s).map((m) => m.state).filter((t) => keyOf(hill, t) !== last); if (!o.length) break;
      last = keyOf(hill, s); s = o[(r() * o.length) | 0];
      if (i + 1 < low || s.out !== 'p' || won(hill, s)) continue;
      if (i > high * 2) break;
      const p = path(hill, s, ends, 20000); const far = p ? p.length - 1 : 99;
      if (far >= low && far <= high) return { state: s, far, go };
      if (p && (!best || Math.abs(far - low) < Math.abs(best.far - low))) best = { state: s, far, go };
    }
  }
  return best;
}

if (process.argv[1].endsWith('own.mjs')) {
  const r = rng(11); const N = +(process.argv[2] ?? 300);
  for (const times of [1, 2, 3]) {
    const tab = {}; let none = 0; let slow = 0; const bad = []; const ms = [];
    for (let i = 0; i < N; i++) { const lv = madeUp(r); const t0 = performance.now(); const g = shake(lv, times, r); const t = performance.now() - t0; ms.push(t); slow = Math.max(slow, t); if (!g) { none++; bad.push(JSON.stringify(lv)); } else { tab[g.far] = (tab[g.far] ?? 0) + 1; if (g.far < 3) bad.push(`${g.far} ${JSON.stringify(lv)}`); } }
    ms.sort((a, b) => a - b); console.log(times, 'shakes, fewest pushes', JSON.stringify(tab), 'none', none, `ms: half ${ms[N >> 1].toFixed(1)}, 95% ${ms[(N * 0.95) | 0].toFixed(0)}, longest ${slow.toFixed(0)}`); console.log(bad.slice(0, 8).join('\n'));
  }
}
