/** Shortest ways on large hills: searched from both ends. */
import { BADGER, FRIEND, MOUSE, PIP, familyOf, keyOf, moves, won } from './rules.mjs';
/** The hills from which one push leads here. */
export function before(hill, s) {
  const o = []; const queue = hill.level.queue; const n = queue ? 1 : s.out.length;
  for (let who = 0; who < n; who++) for (const { cells, ends } of hill.ways) for (const side of [0, 1]) {
    if ((ends === '>' && side) || (ends === '<' && !side)) continue; const q = side ? [...cells].reverse() : cells; if (s.in[q[0]] === BADGER) continue;
    const c = [...s.in]; const came = queue ? s.out.at(-1) : s.out[who]; for (let i = 0; i < q.length - 1; i++) c[q[i]] = s.in[q[i + 1]]; c[q.at(-1)] = came; if (came === BADGER) continue;
    o.push({ in: c.join(''), out: queue ? s.in[q[0]] + s.out.slice(0, -1) : s.out.slice(0, who) + s.in[q[0]] + s.out.slice(who + 1) });
  } return o;
}
/** Every solved hill with these animals; null: more than `cap`. */
export function goals(hill, s0, cap = 6000) {
  const left = {}; for (const w of s0.in + s0.out) left[w] = (left[w] || 0) + 1; const kinds = Object.keys(left); const c = Array(hill.n).fill(''); const res = []; let over = false; const { level, homes, bed } = hill;
  const outs = bed !== null ? null : s0.in.includes(FRIEND) || s0.out.includes(FRIEND) ? (level.queue ? ['ps', 'sp'] : ['ps']) : ['p'];
  if (outs) for (const w of outs[0]) left[w]--; const cell = homes.flatMap((h, k) => h.cells.map((i, j) => [k, i, j]));
  const put = (n) => { if (over) return; if (n === cell.length) { const s = { in: c.join(''), out: outs ? outs[0] : kinds.find((w) => left[w]) }; if (won(hill, s)) for (const out of outs ?? [s.out]) res.push({ in: s.in, out }); if (res.length > cap) over = true; return; }
    const [k, i, j] = cell[n]; const h = homes[k];
    for (const w of kinds) { if (!left[w]) continue; if (level.photos) { if (level.photos[k] && level.photos[k][j] !== w) continue; } else if (i === bed) { if (w !== PIP) continue; } else if (w === PIP || w === FRIEND) continue; else { if (level.nests && (w !== w.toLowerCase()) !== (j === h.cells.length >> 1)) continue; const f = familyOf(w); if (f) { if (h.sign && h.sign !== f && !level.mixed) continue; const same = h.cells.slice(0, j).some((q) => familyOf(c[q]) === f); const other = h.cells.slice(0, j).some((q) => familyOf(c[q]) && familyOf(c[q]) !== f); if (level.mixed ? same : other) continue; } } left[w]--; c[i] = w; put(n + 1); left[w]++; c[i] = ''; } };
  put(0); return over ? null : res;
}
/** The shortest way as states. null: none. undefined: too large. */
export function path(hill, s0, G, cap = 120000) {
  if (won(hill, s0)) return [s0]; const A = new Map([[keyOf(hill, s0), [s0, null]]]); const B = new Map(G.map((s) => [keyOf(hill, s), [s, null]])); let ea = [...A.keys()]; let eb = [...B.keys()];
  const join = (k) => { const p = []; for (let q = k; q; q = A.get(q)[1]) p.unshift(A.get(q)[0]); for (let q = B.get(k)[1]; q; q = B.get(q)[1]) p.push(B.get(q)[0]); return p; };
  while (ea.length && eb.length) { const f = ea.length <= eb.length; const [M, O] = f ? [A, B] : [B, A]; const nx = []; for (const k of f ? ea : eb) { const s = M.get(k)[0]; for (const t of f ? moves(hill, s).map((m) => m.state) : before(hill, s)) { const q = keyOf(hill, t); if (M.has(q)) continue; M.set(q, [t, k]); if (O.has(q)) return join(q); nx.push(q); } } if (f) ea = nx; else eb = nx; if (A.size + B.size > cap) return undefined; }
  return null;
}
