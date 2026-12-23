/** The whole graph of a hill: every position, how far each is from solved, and a player that looks ahead. */
import { homeDone, keyOf, moves, won, familyOf, MOUSE, BADGER, PIP, FRIEND } from './rules.mjs';
export function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function graph(hill, s0, cap = 200000) {
  const at = new Map([[keyOf(hill, s0), 0]]); const list = [s0]; const next = []; const back = [[]];
  for (let i = 0; i < list.length; i++) { next[i] = []; for (const m of moves(hill, list[i])) { const k = keyOf(hill, m.state); let j = at.get(k); if (j === undefined) { j = list.length; if (j >= cap) return null; at.set(k, j); list.push(m.state); back.push([]); } next[i].push(j); back[j].push(i); } }
  const dist = new Int16Array(list.length).fill(-1); const q = []; list.forEach((s, i) => { if (won(hill, s)) { dist[i] = 0; q.push(i); } });
  for (let h = 0; h < q.length; h++) for (const j of back[q[h]]) if (dist[j] < 0) { dist[j] = dist[q[h]] + 1; q.push(j); }
  return { list, next, dist, at };
}
/** What a child can see of being on the way: how many are right already. */
export function good(hill, s) {
  const { level } = hill;
  let a = 0;
  hill.homes.forEach((h, k) => {
    if (level.photos) { const p = level.photos[k]; if (!p) return; const L = p.length; let best = 0; for (let d = 1 - L; d < L; d++) { let m = 0; for (let j = 0; j < L; j++) if (p[j + d] && s.in[h.cells[j]] === p[j + d]) m++; best = Math.max(best, m - Math.abs(d) * 0.4); } a += best; return; }
    const c = {}; let free = 0; for (const i of h.cells) { const w = s.in[i]; if (w === MOUSE || w === BADGER || (w === PIP && i === hill.bed)) free++; else { const f = familyOf(w); if (f) c[f] = (c[f] || 0) + 1; } }
    a += free + (level.mixed ? Object.keys(c).length : h.sign ? c[h.sign] || 0 : Math.max(0, ...Object.values(c)));
  });
  return a + (hill.bed === null ? [...s.out].filter((w) => w === PIP || w === FRIEND).length * 0.5 : 0);
}
export function player(hill, G, from, k, max, r) {
  G.g ||= G.list.map((s) => good(hill, s)); const val = (i, d) => (G.dist[i] === 0 ? 99 : d ? Math.max(G.g[i], ...G.next[i].map((j) => val(j, d - 1) - 0.01)) : G.g[i]);
  const seen = new Set(); let i = from; for (let n = 0; n <= max; n++) { if (G.dist[i] === 0) return n; seen.add(i); let o = G.next[i].filter((j) => !seen.has(j)); if (!o.length) o = G.next[i]; if (!o.length) return null; if (k) { const v = o.map((j) => val(j, k - 1)); const t = Math.max(...v); o = o.filter((_, q) => v[q] >= t - 1e-9); } i = o[(r() * o.length) | 0]; } return null;
}
