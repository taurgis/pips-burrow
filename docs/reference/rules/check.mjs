// node docs/reference/rules/check.mjs : the rules, the first ten levels, the examples and the drafts.
import { readFileSync } from 'node:fs';
import { graph, player, rng } from './graph.mjs';
import { EXAMPLES, LEVELS } from './levels.mjs';
import { homeDone, moves, push, read, start, won } from './rules.mjs';
import { goals, path } from './search.mjs';

let bad = 0;
const must = (ok, name, text) => { if (!ok) { bad += 1; console.log('NOT', name, text); } };
const r = rng(41);

/** Plays the plan of a level, and compares it with a shortest way. */
function play(level) {
  const hill = read(level); let s = start(level);
  must(!won(hill, s), level.id, 'is not solved at the start');
  for (const move of level.plan ?? []) {
    s = push(hill, s, move);
    must(s, level.id, 'its plan only makes pushes that are possible');
    if (!s) return;
  }
  if (level.plan) must(won(hill, s), level.id, 'its plan wins');
  const way = path(hill, start(level), goals(hill, start(level)), 2e6);
  must(way && way.length - 1 === (level.plan?.length ?? level.pushes), level.id, `is shortest (${way && way.length - 1})`);
}

console.log('level  pushes  wins looking 1 and 2 ahead  positions');
for (const level of [...LEVELS, ...EXAMPLES]) {
  play(level);
  const hill = read(level); const all = graph(hill, start(level)); const D = level.plan.length;
  if (!all) { console.log(String(level.id).padStart(5), String(D).padStart(5), '  too large to look at every position'); continue; }
  must(all.dist.every((d) => d >= 0), level.id, 'has no position from which it cannot be solved');
  const rate = [1, 2].map((ahead) => { let n = 0; for (let i = 0; i < 200; i++) if (player(hill, all, 0, ahead, Math.max(2 * D, D + 3), r) !== null) n += 1; return `${Math.round(n / 2)}%`.padStart(5); });
  console.log(String(level.id).padStart(5), String(D).padStart(5), ' ', ...rate, '  ', String(all.list.length).padStart(7));
}

// The rules one by one.
const after = (level, ...pushes) => { const hill = read(level); let s = start(level); for (const p of pushes) s = s && push(hill, s, p); return s && `${s.in}/${s.out}`; };
const done = (level) => won(read(level), start(level));
must(after({ rows: ['rmh'] }, { way: 0, side: 0 }) === 'prm/h', 'push', 'from the left the last one on the right comes out');
must(after({ rows: ['rmh'] }, { way: 0, side: 0 }, { way: 0, side: 1 }) === 'rmh/p', 'push', 'the other side takes it back');
must(after({ rows: ['rm', 'hh'], ends: ['<', ''] }, { way: 0, side: 0 }) === null, 'push', 'a tunnel with one way in');
must(after({ rows: ['#mr'] }, { way: 0, side: 1 }) === null, 'push', 'the badger does not fit through the hole');
must(after({ rows: ['#mr'] }, { way: 0, side: 0 }) === 'p#m/r', 'push', 'but moves along');
must(after({ rows: ['rm', 'ht'], shafts: [1] }, { way: 2, side: 0 }) === 'rphm/t', 'push', 'a shaft from above');
must(after({ rows: ['.r', 'mh'], shafts: [1] }, { way: 2, side: 1 }) === 'hmp/r', 'push', 'a shaft from below, past the earth');
must(after({ rows: ['rm', 'ht'], bends: ['right'] }, { way: 0, side: 0 }) === 'prtm/h', 'push', 'round a bend and out below');
must(after({ rows: ['rm', 'ht'], out: 'ps' }, { way: 1, side: 0, who: 1 }) === 'rmsh/pt', 'push', 'who comes out takes the place of who went in');
must(after({ rows: ['rm'], out: 'ps', queue: true }, { way: 0, side: 0 }) === 'pr/sm', 'push', 'in a queue the one who comes out stands last');
must(after({ rows: ['rm'], out: 'ps', queue: true }, { way: 0, side: 0, who: 1 }) === null, 'push', 'in a queue only the first goes in');
must(done({ rows: ['rrr', 'mm'] }) && !done({ rows: ['rrm'] }) && !done({ rows: ['rrr'], out: 'm' }), 'won', 'one family in a tunnel, and Pip outside');
must(done({ rows: ['rR', '*m', '#h'] }), 'won', 'a little one is family; the mouse and the badger fit anywhere');
must(done({ rows: ['rr', 'mm'], signs: 'rm' }) && !done({ rows: ['rr', 'mm'], signs: 'mr' }) && done({ rows: ['rr', 'mm'], signs: 'r.' }), 'won', 'the family of the sign');
must(done({ rows: ['rRr'], nests: true }) && !done({ rows: ['Rrr'], nests: true }), 'won', 'the little one in the middle');
must(done({ rows: ['rrmm', 'rrmm'], rooms: true }) && !done({ rows: ['rrrr', 'mmmm'], rooms: true }), 'won', 'rooms go over two tunnels');
must(done({ rows: ['rmh', 'hmr'], mixed: true }) && !done({ rows: ['rmr', 'hmr'], mixed: true }), 'won', 'a sleepover: all different');
must(done({ rows: ['rmr', 'mrm'], photos: ['rmr', ''] }) && !done({ rows: ['mrr', 'mrm'], photos: ['rmr', ''] }), 'won', 'as in the photo, the other tunnel is free');
must(done({ rows: ['rpr', 'mm.'], out: 'm', bed: [0, 1] }) && !done({ rows: ['prr', 'mm.'], out: 'm', bed: [0, 1] }), 'won', 'Pip in his bed, somebody else outside');
must(homeDone(read({ rows: ['rrr', 'mmh'] }), start({ rows: ['rrr', 'mmh'] }), 0), 'home', 'a tunnel knows by itself that it is right');
{ const level = { rows: ['rrrr', 'mmm#'], ends: ['>', '<'] }; const all = graph(read(level), start(level)); must(all.dist.some((d) => d < 0), 'badger', 'in a tunnel with one way in a badger can close it for good: that pair is forbidden'); }

for (const file of ['levels200', 'families200']) {
  const list = JSON.parse(readFileSync(new URL(`../level-variety/data/${file}.json`, import.meta.url), 'utf8'));
  for (const level of list) play(level);
  console.log(file, list.length, 'drafts looked at');
}
console.log(bad ? `${bad} problems` : 'all good');
process.exitCode = bad ? 1 : 0;
