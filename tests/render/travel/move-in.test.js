/**
 * Those who move into a hill of one's own walk there, those who make room walk away, and nobody
 * passes through anybody or sinks into a floor on the way: measured as `npm run clip` measures the
 * pushes, with the same limits, over what a child can do while building. Both are measured together,
 * with those who stay, as they are on the screen.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrivals, departures, emptyHill, levelOf, moveIn, putExtra, resize, tunnels } from '../../../src/core/own-hill.js';
import { start } from '../../../src/core/rules.js';
import { planPush, restOf } from '../../../src/render/travel/index.js';
import { crewOf, FAMILIES, readLevel } from '../../../src/shared/hill.js';
import { layoutOf } from '../../../src/shared/layout.js';
import { createReport, good, measure } from '../../../tools/clip/measure.mjs';
import { madeUp, seeded } from '../../core/own-hills.mjs';
import { partOnly } from 'pips-engine/testing/part.mjs';

/** A hill on the board, as the maker shows it (app/own-board.js). */
function onBoard(own) {
  const level = levelOf(own, 1);
  const hill = readLevel(level);
  return { level, state: start(hill), layout: layoutOf(hill), crew: crewOf(level) };
}

const turnOf = (state, more) => ({ push: { way: 0, side: 0 }, before: state, state, line: [], came: -1, popped: -1, closed: [], opened: [], won: false, ...more });
/** Leavers keep their numbers of the old hill: beside those of the new one they count from here. */
const OTHERS = 100;

/**
 * What a change shows, as app/own-walks.js plays it: those leaving on the old board first when a
 * tunnel goes away, then on the new one everybody who stays, walks in or is still on the way out.
 */
function walk(before, next, report, calm = false) {
  const made = onBoard(next);
  const walkers = arrivals(before, next).map(({ spot, ...how }) => ({ id: made.state.spots[spot], ...how }));
  const coming = walkers.length ? planPush(made.layout, turnOf(made.state, { moveIn: walkers }), { crew: made.crew, calm }) : null;
  const was = before ? onBoard(before) : null;
  const going = was ? departures(before, next).map((spot) => was.state.spots[spot]) : [];
  const leaving = going.length ? planPush(was.layout, turnOf(was.state, { moveOut: going }), { crew: was.crew, calm }) : null;
  if (!coming && !leaving) return { walks: 0, end: 0, going: 0 };
  const scenario = `${before?.rows} to ${next.rows} ${next.shaft ?? ''}`;
  let from = 0;
  if (leaving && next.rows.length < before.rows.length) {
    from = Math.max(...leaving.cues.filter((one) => one.cue === 'land').map((one) => one.at));
    measure(report, was.layout, was.crew, { end: from, sample: leaving.sample }, `leaving first: ${scenario}`);
  }
  const crew = [...made.crew];
  for (const id of going) crew[OTHERS + id] = was.crew[id];
  const comes = new Set(walkers.map((one) => one.id));
  const stays = [...restOf(made.layout, made.state, { crew: made.crew })].filter(([id]) => !comes.has(id) && made.crew[id].animal);
  const end = Math.max(coming?.end ?? 0, leaving ? leaving.end - from : 0);
  measure(report, made.layout, crew, {
    end,
    sample(t) {
      const picture = coming?.sample(t) ?? { poses: new Map(), springs: [0, 0] };
      const poses = new Map([...stays, ...picture.poses]);
      for (const [id, pose] of leaving?.sample(t + from).poses ?? []) poses.set(OTHERS + id, pose);
      return { ...picture, poses };
    },
  }, scenario);
  return { walks: coming ? 1 : 0, end: from + (coming?.end ?? 0), going: going.length, out: leaving?.end ?? 0 };
}

const said = (report) => `gap ${report.gap.toFixed(3)}, depth ${report.depth.toFixed(3)}: ${report.closest.map((c) => `${c.room.toFixed(3)} ${c.scenario} ${c.who}`).join('; ')}`;

/** One thing that a child does with a hill. */
function something(hill, random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const r = Math.floor(random() * hill.rows.length);
  const what = pick(['in', 'in', 'in', 'in', 'end', 'end', 'extra', 'more', 'less']);
  if (what === 'in') return moveIn(hill, r, pick(FAMILIES));
  if (what === 'end') return resize(hill, r, pick([0, 1]));
  if (what === 'extra') return putExtra(hill, pick([null, 'shaft', 'mouse', 'badger']), r, Math.floor(random() * 4));
  return tunnels(hill, what === 'more' ? 1 : -1);
}

test('whatever a child does with a hill, those who walk in touch nobody', () => {
  const random = seeded(5);
  const report = createReport();
  let walks = 0;
  let left = 0;
  let longest = 0;
  let farthest = 0;
  for (let n = 0; n < (partOnly(import.meta.url) ? 6 : 60); n += 1) {
    let hill = emptyHill('meadow');
    for (let step = 0; step < 24; step += 1) {
      const next = something(hill, random);
      if (next === hill) continue;
      const shown = walk(hill, next, report);
      walks += shown.walks;
      left += shown.going;
      longest = Math.max(longest, shown.end);
      farthest = Math.max(farthest, shown.out ?? 0);
      hill = next;
    }
  }
  assert.ok(walks > (partOnly(import.meta.url) ? 40 : 500), `${walks} walks`);
  assert.ok(good(report), said(report));
  assert.ok(left > (partOnly(import.meta.url) ? 10 : 200), `${left} left`);
  assert.ok(longest < 6, `${longest.toFixed(1)} s`);
  assert.ok(farthest <= 5, `${farthest.toFixed(1)} s on the way out`);
});

test('with calm motion too, and when a whole hill comes back at once', () => {
  const random = seeded(9);
  const report = createReport();
  for (let n = 0; n < 40; n += 1) {
    const hill = madeUp(random);
    walk(null, hill, report, true);
    walk(null, hill, report);
  }
  assert.ok(good(report), said(report));
});

test('a family makes room for another, and a tunnel goes with those in it, calm or not', () => {
  const report = createReport();
  for (const calm of [false, true]) {
    let now = tunnels(tunnels(emptyHill('meadow'), 1), 1);
    for (let r = 0; r < 4; r += 1) now = resize(resize(now, r, 0), r, 1);
    ['rabbit', 'toad', 'otter', 'shelduck'].forEach((family, r) => { now = moveIn(now, r, family); });
    // every family into every tunnel after another, then tunnel after tunnel away
    for (let n = 0; n < 7 * 4; n += 1) {
      const next = moveIn(now, n % 4, FAMILIES[(n + Math.floor(n / 7)) % FAMILIES.length]);
      walk(now, next, report, calm);
      now = next;
    }
    while (now.rows.length > 2) {
      const next = tunnels(now, -1);
      walk(now, next, report, calm);
      now = next;
    }
  }
  assert.ok(good(report), said(report));
});
