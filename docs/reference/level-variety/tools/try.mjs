/** What one idea, goal or shape does: every position of a small hill, and how often a simulated player wins. node try.mjs [part of a name] */
import { read, start, won, homeDone, PIP, FRIEND } from '../../rules/rules.mjs'; import { graph, player, rng } from '../../rules/graph.mjs';
const T = {
 'base 3x3': { rows: ['rrr','mmm','hhh'] },
 'badger 2x4': { rows: ['rrrr','mmm#'] },
 'badger+ends 2x4': { rows: ['rrrr','mmm#'], ends: ['>','<'] },
 'badger+ends 3x3': { rows: ['rrr','mmm','hh#'], ends: ['>','<','>'] },
 'mixed 3x3': { rows: ['rmh','rmh','rmh'], mixed: true },
 'mixed 4x3 (4 fam)': { rows: ['rmh','rmt','rht'], mixed: true },
 'mixed 2x3+': { rows: ['rmh','rmt'], mixed: true },
 'photo 1 of 2x3': { rows: ['rmr','rmm'], photos: ['rmr',''] },
 'photo 1 of 3x3': { rows: ['rmh','rmh','mrh'], photos: ['','rmh',''] },
 'photo 2 of 3x3': { rows: ['rmr','rrm','hmh'], photos: ['rmr','','hmh'] },
 'photo 2 of 2x3': { rows: ['rmr','mrm'], photos: ['rmr','mrm'] },
 'photo 3 of 3x3': { rows: ['rmr','mhm','hrh'], photos: ['rmr','mhm','hrh'] },
 'bed 2x3': { rows: ['rpr','mmm'], out: 'h', bed: [0,1] },
 'bed 2x4': { rows: ['rprr','mmmm'], out: 'h', bed: [0,1] },
 'bed 3x3': { rows: ['rrr','mpm','hhh'], out: 'm', bed: [1,1] },
 'queue 2x3': { rows: ['rrr','mmm'], out: 'ps', queue: true },
 'queue 2x4': { rows: ['rrrr','mmmm'], out: 'ps', queue: true },
 'queue 3x3': { rows: ['rrr','mmm','hhh'], out: 'ps', queue: true },
 'choose 3x3': { rows: ['rrr','mmm','hhh'], out: 'ps' },
 'S 3x3': { rows: ['rrr','mmm','hhh'], bends: ['right','left'] },
 'S 3x2': { rows: ['rr','mm','hh'], bends: ['right','left'] },
 'bend+row 3x3': { rows: ['rrr','mmm','hhh'], bends: ['right'] },
 'bend+shaft 3x3': { rows: ['rrr','mmm','hhh'], bends: ['right'], shafts:[0] },
 'S+shaft 3x3': { rows: ['rrr','mmm','hhh'], bends: ['right','left'], shafts:[1] },
 '2 shafts 3x3': { rows: ['rrr','mmm','hhh'], shafts:[0,2] },
 '1 shaft 3x3': { rows: ['rrr','mmm','hhh'], shafts:[1] },
 '3 shafts 3x3': { rows: ['rrr','mmm','hhh'], shafts:[0,1,2] },
 'uneven+shaft diamond': { rows: ['.rr.','mmmm','.hh.'], shafts:[1] },
 'uneven stairs': { rows: ['rr..','.mmm','hhhh'] , shafts:[1]},
 'rooms 2x4': { rows: ['rrmm','rrmm'], rooms: true },
 'nests 2x3': { rows: ['rRr','mMm'], nests: true },
};
const r = rng(5); const pick = process.argv.slice(2);
for (const [name, lv] of Object.entries(T)) { if (pick.length && !pick.some((p) => name.includes(p))) continue;
  const hill = read(lv); const s0 = start(lv); if (!won(hill, s0)) console.log('not solved?', name);
  const G = graph(hill, s0); if (!G) { console.log(name, 'too large'); continue; }
  const dead = G.dist.filter((d) => d < 0).length / G.dist.length; const ok = (s) => (lv.bed ? s.out === 'p' : [...s.out].every((w) => w === PIP || w === FRIEND));
  const starts = G.list.map((_, i) => i).filter((i) => G.dist[i] > 0 && ok(G.list[i])); const hist = {}; starts.forEach((i) => { hist[G.dist[i]] = (hist[G.dist[i]] || 0) + 1; });
  let line = `${name.padEnd(22)} ${String(G.list.length).padStart(6)} st, dead ${(dead * 100).toFixed(0)}%, max ${Math.max(...starts.map((i) => G.dist[i]))} |`;
  for (const D of [3, 5, 6, 7]) { const at = starts.filter((i) => G.dist[i] === D); if (!at.length) continue; const w = [0, 1, 2].map((k) => { let a = 0; let n = 0; for (let q = 0; q < 40; q++) { const i = at[(r() * at.length) | 0]; for (let t = 0; t < 4; t++) { n++; if (player(hill, G, i, k, Math.max(2 * D, D + 3), r) !== null) a++; } } return Math.round(100 * a / n); }); line += ` ${D}: ${w.join('/')} |`; } console.log(line); }
