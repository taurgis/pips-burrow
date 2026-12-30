/**
 * The guests of Pip's hill (docs/plan.md, K1 to K3). Every kind in `KINDS` is
 * held to the same rules, so a new one needs no test of its own for these.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuest, guestSteps, KINDS } from '../../../src/render/guests/index.js';
import { SOUNDS } from '../../../src/audio/effects.js';
import { GUESTS } from '../../../src/shared/guests.js';
import { depthIn } from '../../../src/render/guests/burrow.js';
import { farthest, film, FRAME, furthest, MADE, one, whole } from './drawn.js';
import { casesOf } from 'pips-engine/testing/part.mjs';

/**
 * One guest's share: two calls (itself and its ink line) and these triangles, ink
 * included. Twenty of them then take 40 of the calls of a frame, and leave the
 * hill room for itself and Pip (docs/architecture.md section 5).
 */
const BUDGET = { high: 5600, balanced: 3600, saver: 1300 };
/** What the whole hill's company may take of the triangles of a frame. */
const HILL = { high: 120_000, balanced: 75_000, saver: 26_000 };
const PRESETS = /** @type {(keyof typeof BUDGET)[]} */ (['high', 'balanced', 'saver']);

/** Nobody goes further than this from one picture to the next. */
const STEP = 0.08;
/** No part may be deeper in the earth than this: the tip of a toe or of a feeler brushes. */
const BRUSH = 0.03;

test('every kind is a guest of a part', () => {
  const names = GUESTS.map((guest) => guest.name);
  for (const name of casesOf(import.meta.url, MADE, 4)) assert.ok(names.includes(name), name);
});

test('a guest says how long its tap and its arrival take, and only sounds that there are', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { guest } = one(name);
    for (const { long, sounds } of [guest, guest.arrive]) {
      assert.ok(long > 1 && long <= 8, `${name}: ${long} s`);
      assert.ok(sounds.length, name);
      for (const [at, sound] of sounds) {
        assert.ok(at >= 0 && at < long, `${name}: ${sound} at ${at}`);
        assert.ok(SOUNDS[`guest-${sound}`], `${name}: ${sound}`);
      }
    }
    assert.equal(guest.arrive.from.length, 3);
  }
});

test('each guest, and twenty of the dearest together, stay within budget in all three qualities', (t) => {
  for (const preset of PRESETS) {
    let dearest = 0;
    for (const name of casesOf(import.meta.url, MADE, 4)) {
      const guest = createGuest(/** @type {any} */ (name), { preset });
      const meshes = guest.object.children;
      assert.equal(meshes.length, 2, `${name}: itself and its ink line`);
      let triangles = 0;
      for (const mesh of /** @type {any[]} */ (meshes)) {
        assert.equal(mesh.castShadow, false, `${name}: a soft shade lies under a guest instead`);
        // Without ink lines the engine leaves the line out.
        if (!mesh.userData.ink || preset !== 'saver') triangles += mesh.geometry.index.count / 3;
      }
      t.diagnostic(`${name} ${preset}: ${triangles}`);
      assert.ok(triangles <= BUDGET[preset], `${name}, ${preset}: ${triangles} triangles`);
      dearest = Math.max(dearest, triangles);
      guest.dispose();
    }
    assert.ok(dearest * GUESTS.length <= HILL[preset], `${preset}: ${dearest} times ${GUESTS.length}`);
  }
});

test('its shape can be made ahead in steps', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const steps = guestSteps(/** @type {any} */ (name), 'balanced');
    assert.equal(steps.length, KINDS[name].build({}, 'balanced').length + 2);
    for (const step of steps) step();
    assert.equal(guestSteps(/** @type {any} */ (name), 'balanced').length, 0, 'made once');
    createGuest(/** @type {any} */ (name)).dispose();
  }
});

test('nothing jumps between two pictures, over the whole time of everything it does', (t) => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    for (const [what, seconds] of whole(name)) {
      let worst = 0;
      let when = 0;
      film(name, what, seconds, (before, now, at) => {
        const moved = furthest(before, now);
        if (moved > worst) [worst, when] = [moved, at];
      });
      t.diagnostic(`${name} ${what}: ${worst.toFixed(3)} at ${when.toFixed(2)} s`);
      assert.ok(worst < STEP, `${name}, ${what}: ${worst.toFixed(3)} at ${when.toFixed(2)} s`);
    }
  }
});

/** A day, a tap on it at `clock`, a tap during that tap, and the day after. */
function tapping(clock, long) {
  const run = (what, from, seconds) => Array.from({ length: Math.round(seconds * 60) }, (_, i) => [what, from + i * FRAME]);
  return /** @type {['live'|'act'|'arrive', number][]} */ ([
    ...run('live', clock, 0.5), ...run('act', 0, long * 0.45), ...run('act', 0, long), ...run('live', clock + long + 2, 1),
  ]);
}

/** Moments at which a tap may find a guest. */
const CLOCKS = [0.4, 3.3, 7.1, 9.5, 12.9];

test('a tap on top of a tap and the day that goes on after it begin without a jump', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { guest, vertices } = one(name);
    for (const clock of CLOCKS) {
      let before = null;
      for (const [what, at] of tapping(clock, guest.long)) {
        guest.pose(what, at);
        const now = vertices();
        if (before) assert.ok(furthest(before, now) < STEP * 1.6, `${name}: ${what} ${at.toFixed(2)} after ${clock}, ${furthest(before, now).toFixed(3)}`);
        before = now;
      }
    }
  }
});

/** A tap may come at any moment: every `EVERY` seconds, watched until it has gone over. */
const EVERY = 0.2;
const WATCH = 2;

for (const name of casesOf(import.meta.url, MADE, 4)) {
  test(`${name}: a tap at every moment neither hurries it nor puts it into its home`, (t) => {
    const { guest, posed, own, part } = one(name);
    const { earth = [] } = KINDS[name];
    let most = 0;
    let [now, before] = [posed(), posed()];
    for (const [what, long] of /** @type {const} */ ([['live', 30], ['act', guest.long], ['arrive', guest.arrive.long]])) {
      for (let at = 0; at < long; at += EVERY) {
        // Calm first, so that nothing is left of the tap before.
        guest.pose('live', 0, true);
        guest.pose(what, at);
        posed(before);
        for (let frame = 0; frame <= WATCH * 60; frame += 1) {
          guest.pose('act', frame * FRAME);
          posed(now);
          const where = () => `${name}: ${(frame * FRAME).toFixed(2)} s after a tap at ${at.toFixed(1)} s of ${what}`;
          const step = farthest(before, now);
          if (step > most) most = step;
          if (step >= STEP * 1.6) assert.fail(`${where()}, ${step.toFixed(3)}`);
          if (frame % 4 === 0) {
            for (let i = 0; i < own.length; i += 1) {
              if (!own[i] || Number.isNaN(now[i * 3])) continue;
              for (const home of earth) {
                const depth = depthIn(home, [now[i * 3], now[i * 3 + 1], now[i * 3 + 2]]);
                if (depth > BRUSH) assert.fail(`${where()}: ${part[i]} ${depth.toFixed(3)} into the earth`);
              }
            }
          }
          [before, now] = [now, before];
        }
      }
    }
    t.diagnostic(`${name}: ${most.toFixed(3)}`);
  });
}

test('a picture follows from the time alone', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const fresh = one(name);
    const used = one(name);
    for (const what of /** @type {const} */ (['act', 'arrive'])) {
      fresh.guest.pose(what, 1.9);
      for (let t = 0; t <= 1.9; t += FRAME) used.guest.pose(what, t);
      used.guest.pose(what, 1.9);
      assert.ok(furthest(fresh.vertices(), used.vertices()) < 1e-3, `${name}, ${what}`);
    }
  }
});

const inPool = (pools, v) => pools.some(({ x, z, rx, rz }) => ((v.x - x) / rx) ** 2 + ((v.z - z) / rz) ** 2 < 1);

test('nobody goes into the ground, but into its own water', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { water = [] } = KINDS[name];
    for (const [what, seconds] of whole(name)) {
      film(name, what, seconds, (_, now, at, { own, part }) => {
        now.forEach((v, i) => {
          if (v && own[i] && v.y < -0.03 && !inPool(water, v)) assert.fail(`${name}, ${what} at ${at.toFixed(2)}: ${part[i]} at ${v.toArray().map((n) => n.toFixed(2))}`);
        });
      }, 1 / 30);
    }
  }
});

test('nobody goes through its home, also not when tapped again and again', (t) => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { earth = [] } = KINDS[name];
    const { guest, vertices, own, part } = one(name);
    let worst = 0;
    const check = (what, at) => {
      guest.pose(what, at);
      vertices().forEach((v, i) => {
        if (!v || !own[i]) return;
        for (const home of earth) {
          const depth = depthIn(home, [v.x, v.y, v.z]);
          worst = Math.max(worst, depth);
          if (depth > BRUSH) assert.fail(`${name}, ${what} at ${at.toFixed(2)}: ${part[i]} ${depth.toFixed(3)} into the earth, at ${v.toArray().map((n) => n.toFixed(2))}`);
        }
      });
    };
    for (const [what, seconds] of whole(name)) for (let at = 0; at <= seconds; at += 1 / 30) check(what, at);
    for (const clock of CLOCKS) for (const [what, at] of tapping(clock, guest.long)) check(what, at);
    t.diagnostic(`${name}: ${worst.toFixed(3)}`);
  }
});

test('nothing goes through itself', (t) => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    for (const { parts, of, c, r, slack = 0.02, tip = 0 } of KINDS[name].clear ?? []) {
      const drawn = one(name, 'high');
      const built = drawn.built();
      // How far each vertex sits from where its part hinges, to look at the far end only.
      const hinge = (part) => {
        drawn.guest.pose('live', 0);
        const rest = built.filter((_, i) => drawn.part[i] === part);
        const middle = rest.reduce((sum, v) => sum.add(v), rest[0].clone().set(0, 0, 0)).divideScalar(rest.length);
        const from = drawn.bone(part).getWorldPosition(rest[0].clone());
        return { far: Math.max(...rest.map((v) => v.distanceTo(from))), from, middle };
      };
      const ends = tip ? Object.fromEntries(parts.map((part) => [part, hinge(part)])) : {};
      let worst = -1;
      const check = (what, at) => {
        drawn.guest.pose(what, at);
        const now = drawn.vertices();
        const back = of ? drawn.toRest(of) : null;
        now.forEach((v, i) => {
          const part = drawn.part[i];
          if (!v || !parts.includes(part)) return;
          if (tip) {
            const hingeNow = drawn.pivot(part);
            if (v.distanceTo(hingeNow) < tip * ends[part].far) return;
          }
          if (back) v.applyMatrix4(back);
          const deep = (1 - Math.hypot((v.x - c[0]) / r[0], (v.y - c[1]) / r[1], (v.z - c[2]) / r[2])) * Math.min(...r);
          worst = Math.max(worst, deep);
          if (deep > slack) assert.fail(`${name}, ${what} at ${at.toFixed(2)}: ${part} ${deep.toFixed(3)} into ${of ?? 'the ball'}`);
        });
      };
      for (const [what, seconds] of whole(name)) for (let at = 0; at <= seconds; at += 1 / 20) check(what, at);
      t.diagnostic(`${name} ${parts[0]} in ${of}: ${worst.toFixed(3)}`);
    }
  }
});

test('a foot that stands does not slide', (t) => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { feet = [], water = [] } = KINDS[name];
    for (const [what, seconds] of whole(name)) {
      const drawn = one(name, 'high');
      // The lowest point of each foot, at rest: the ground it stands on.
      const soles = feet.map((foot) => {
        const built = drawn.built();
        const own = built.map((v, i) => [v, i]).filter(([, i]) => drawn.part[i] === foot);
        return own.reduce((low, next) => (next[0].y < low[0].y ? next : low))[1];
      });
      const stands = feet.map(() => null);
      let worst = 0;
      for (let at = 0; at <= seconds; at += FRAME) {
        drawn.guest.pose(what, at);
        const now = drawn.vertices();
        soles.forEach((sole, f) => {
          const v = now[sole];
          // Over its own water a foot stands on nothing: there it paddles.
          if (!v || v.y > 0.006 || inPool(water, v)) {
            stands[f] = null;
            return;
          }
          stands[f] ??= v.clone();
          const slid = Math.hypot(v.x - stands[f].x, v.z - stands[f].z);
          worst = Math.max(worst, slid);
          assert.ok(slid < 0.02, `${name}, ${what} at ${at.toFixed(2)}: ${feet[f]} slid ${slid.toFixed(3)}`);
        });
      }
      t.diagnostic(`${name} ${what}: ${worst.toFixed(3)}`);
    }
  }
});

test('it arrives from somewhere else, and ends at home', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { guest, vertices, own } = one(name);
    const middle = () => {
      const all = vertices().filter((v, i) => v && own[i]);
      return all.reduce((sum, v) => sum.add(v), all[0].clone().set(0, 0, 0)).divideScalar(all.length);
    };
    guest.pose('live', 0);
    const home = middle();
    guest.pose('arrive', 0);
    assert.ok(middle().distanceTo(home) > 0.7, `${name} starts ${middle().distanceTo(home).toFixed(2)} from home`);
    guest.pose('arrive', guest.arrive.long);
    assert.ok(middle().distanceTo(home) < 0.12, `${name} ends ${middle().distanceTo(home).toFixed(2)} from home`);
  }
});

test('in calm motion it is simply there and breathes, whatever it is asked', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    const { guest, vertices } = one(name);
    guest.pose('live', 0, true);
    const first = vertices();
    let most = 0;
    for (const what of /** @type {const} */ (['live', 'act', 'arrive'])) {
      for (let t = 0; t <= 8; t += 0.25) {
        guest.pose(what, t, true);
        most = Math.max(most, furthest(first, vertices()));
      }
    }
    assert.ok(most > 0.002, `${name} breathes`);
    assert.ok(most < 0.04, `${name} holds still: ${most.toFixed(3)}`);
  }
});

test('about its day it moves, and at a tap it does more', () => {
  for (const name of casesOf(import.meta.url, MADE, 4)) {
    for (const [what, seconds] of /** @type {const} */ ([['live', 30], ['act', one(name).guest.long]])) {
      let far = 0;
      let first = null;
      film(name, what, seconds, (before, now) => {
        first ??= before;
        far = Math.max(far, furthest(first, now));
      }, 1 / 20);
      assert.ok(far > (what === 'act' ? 0.2 : 0.06), `${name}, ${what}: ${far.toFixed(3)}`);
    }
    assert.equal(typeof KINDS[name].moves, 'function');
  }
});
