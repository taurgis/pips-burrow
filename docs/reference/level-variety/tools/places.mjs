/** What each of the 200 places asks for: the new thing of each part, its role, and what may come with it. */
export const ROLES = ['show', 'easy', 'think', 'small', 'think', 'easy', 'think', 'easy', 'peak', 'feast'];
export const PLACES = ['meadow', 'meadow', 'patch', 'patch', 'patch', 'roots', 'roots', 'roots', 'stream', 'stream', 'stream', 'autumn', 'autumn', 'autumn', 'evening', 'evening', 'evening', 'feast', 'feast', 'feast'];
/** `approved`: the game plan as it was. `wide`: with four other goals, a second shaft and shapes. */
export const NEW = {
  approved: [null, 'signs', 'uneven', 'shaft', null, 'ends', 'mouse', null, 'badger', 'two', null, 'nests', null, 'bend', null, 'rooms', null, null, null, null],
  wide: [null, 'signs', 'uneven', 'shaft', null, 'ends', 'mouse', 'photos', 'badger', 'two', 'shafts', 'nests', null, 'bend', 'bed', 'rooms', 'queue', null, null, null],
};
/** Mixed tunnels come in the middle of part 5, where the only other news is a fourth tunnel. */
const MIXED = 46;
export const GOALS = ['mixed', 'photos', 'nests', 'bed', 'rooms'];
const OUT = ['two', 'queue', 'bed'];
const NO = ['uneven nests', 'uneven rooms', 'bend rooms', 'bend nests', 'bend ends', 'two signs', 'queue signs', 'badger ends', 'mixed signs', 'photos signs', 'bed signs', 'bend shafts', 'shaft shafts', 'bend shaft', 'badger bed', 'mouse photos', 'badger photos', 'rooms shafts', 'nests shafts', 'rooms signs'];
export const together = (a, b) => a !== b && !(GOALS.includes(a) && GOALS.includes(b)) && !(OUT.includes(a) && OUT.includes(b)) && !NO.some((p) => p === `${a} ${b}` || p === `${b} ${a}`);
export function recipe(n, r, plan = 'wide') {
  const part = (n - 1) / 10 | 0; const role = ROLES[(n - 1) % 10]; const pick = (a) => a[(r() * a.length) | 0]; const own = NEW[plan][part]; const known = NEW[plan].slice(0, part).filter(Boolean); if (plan === 'wide' && n > MIXED) known.push('mixed'); const ideas = own ? [own] : [];
  const add = (list) => { const o = list.filter((k) => ideas.every((i) => together(k, i))); if (o.length) ideas.push(pick(o)); };
  if (n > 10 && role !== 'show') {
    const goals = known.filter((k) => GOALS.includes(k) || k === 'queue'); const wantsGoal = plan === 'wide' && goals.length && !GOALS.includes(own) && [4, 8].includes(n % 10);
    if (own && role === 'easy' && n % 10 !== 2 && plan === 'wide' && r() < 0.5) ideas.pop(); // a rest from the new thing
    if (wantsGoal) { if (role === 'small') ideas.length = 0; add(goals); } else if (!ideas.length) add(known); else if (role !== 'easy' && role !== 'small' && r() < 0.6) add(known);
    if (!own && role !== 'small' && ideas.length < 2 && r() < 0.55) add(known);
  } else if (n > 10 && !own) add(known);
  if (plan === 'wide' && n === MIXED) { ideas.length = 0; ideas.push('mixed'); } if (plan === 'wide' && part > 16 && n % 10 === 3 && !ideas.some((i) => GOALS.includes(i))) { ideas.length = 0; add(known.filter((k) => GOALS.includes(k))); }
  const has = (x) => ideas.includes(x); const top = n < 4 ? 2 : n < 41 ? 3 : n < 121 ? 4 : 5; let T = role === 'small' || role === 'show' ? pick([2, 3]) : role === 'feast' ? top : pick([2, 3, 3, 4, 4, 5].filter((x) => x <= top));
  if ((has('shaft') || has('shafts') || has('bend')) && T < 3) T = 3; if (has('nests') || has('bed') || has('mixed') || has('photos')) T = Math.min(T, 3); if (has('two') || has('queue')) T = Math.min(T, 4); let L = T > 4 ? 3 : pick(n < 7 ? [3] : [3, 3, 4]); if (has('nests') || has('bend') || has('photos') || (has('mixed') && T > 2)) L = 3; if (has('rooms')) { L = 4; T = 2; }
  let rows; // x: a place, .: earth
  const S = { 2: ['xx. xxxx'.replace('xx.', '.xx.'), 'xxx. xxxx', 'xx.. xxxx', 'xxxx .xx.', '.xxx xx..'], 3: ['.xx. xxxx .xx.', '..xx .xxx xxxx', 'xx.. xxx. xxxx', '.xx. .xxx xxxx', 'xxxx .xx. xxxx', 'xxx. .xx. .xxx', 'x.. xxx xxx'], 4: ['.xx. xxxx xxxx .xx.', 'xx.. xxx. .xxx ..xx', '..xx .xxx .xxx xxxx', 'xxx. .xx. .xx. .xxx'], 5: ['.xx. .xx. xxxx .xxx .xx.', 'xx.. xxx. .xx. .xxx ..xx', '.xx. xxx. .xxx xxx. .xx.'] };
  if (has('uneven')) rows = pick(S[T]).split(' '); else { rows = Array(T).fill('x'.repeat(L)); if (plan === 'wide' && n > 20 && L === 3 && !has('bend') && !has('rooms') && r() < 0.45) { const o = pick([[0, 1], [1, 0], [0, 1, 1], [1, 0, 1], [0, 0, 1], [0, 1, 0]]); rows = rows.map((_, i) => (o[i % o.length] ? '.xxx' : 'xxx.')); } }
  const fams = has('mixed') ? Math.max(L, pick([3, 4])) : Math.min(4, has('nests') ? 3 : 4, T, has('rooms') ? 2 : 9, pick(T > 2 ? [3, 3, 4, 2] : [2])) || 2;
  const D = role === 'show' ? pick([2, 3]) : role === 'small' ? pick([3, 4]) : role === 'easy' ? pick([3, 4, 5]) : role === 'feast' ? pick([4, 5]) : role === 'think' ? pick([4, 5, 6]) : pick([5, 6, 7]);
  return { n, role, place: PLACES[part], ideas: ideas.sort(), rows, fams: Math.max(has('mixed') ? L : 2, fams), D };
}
