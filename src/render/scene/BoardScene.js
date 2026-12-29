/**
 * @file The board of a level (contracts.js, `Board`). It only connects the parts in this folder:
 * what is where comes from the state (picture.js) or from a plan of render/travel/ (moves.js), one
 * frame at a time (frame.js), and the finger, the party and Pip are laid over it. It knows no rule.
 */

import { Group } from 'three';
import { createHurry } from 'pips-engine/feel/hurry.js';
import { peek as peekOf } from '../../core/rules.js';
import { crewOf, readLevel } from '../../shared/hill.js';
import { COLUMN, layoutOf } from '../../shared/layout.js';
import { createCast } from './cast.js';
import { createCheer } from './cheer.js';
import { createSleep } from './sleep.js';
import { createEffects } from './effects.js';
import { extentOf } from './extent.js';
import { createFit } from './fit.js';
import { frameOf } from './frame.js';
import { createGuard } from './guard.js';
import { createHost } from './host.js';
import { BOARD_IDEAS } from './ideas/index.js';
import { createLean } from './lean.js';
import { createMoves } from './moves.js';
import { createPartyShow } from './party.js';
import { lampsBetween, lampsOf } from './picture.js';
import { CARRY_Z, createPins } from './pins.js';
import { prepareSteps, rehearseSteps } from './prepare.js';
import { createReactions } from './react.js';
import { createScenery } from './scenery.js';
import { arrowAt, pointOf, targetAt } from './targets.js';
import { createTeach } from './teach.js';
import { createThings } from './things.js';

/** The smallest thing a finger is asked to hit, in CSS px. */
const FINGER_PX = 44;

/** @typedef {import('../../contracts.js').Board} Board */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Turn} Turn */
/** @typedef {import('./moves.js').OnCue} OnCue */

/** Seconds Pip waves at the end of a part, with and without movement. */
const REST_S = 1.2;
const REST_CALM_S = 0.3;

/** @param {import('../../contracts.js').Engine} engine @param {{ report?: (error: unknown) => void }} [options]
 * @returns {Board} */
export function createBoard(engine, { report } = {}) {
  const root = new Group();
  engine.scene.add(root);
  const guard = createGuard(report);
  const fit = createFit(engine);
  const scenery = createScenery(engine, root);
  const cast = createCast(engine, root);
  /** What an idea may ask of those in the hill. */
  const things = createThings(engine, root, {
    wave: (id) => { reactions.wave(id); stir(1); },
    shake: (id, out) => { reactions.no(id, out); stir(1); },
    face: (id, other) => { reactions.face(id, other); stir(2); },
    pip: (mood) => { cast.pip?.setPose(mood); stir(1.5); },
  });
  const effects = createEffects(root);
  const festive = createPartyShow(root, engine);
  const moves = createMoves(guard);
  /** A finger came while something moves: the rest of it goes quicker. */
  const rush = createHurry();
  const lean = createLean();
  const reactions = createReactions();
  const cheer = createCheer();
  const sleep = createSleep();
  const host = createHost();
  const teach = createTeach();
  const pins = createPins(engine, root);

  /** The level on the screen. @type {{ level: import('../../contracts.js').Level,
   *  hill: import('../../contracts.js').Hill, layout: import('../../contracts.js').Layout,
   *  crew: readonly import('../../contracts.js').Figure[] }|null} */
  let made = null;
  /** @type {State|null} */
  let state = null;
  /** @type {import('../../contracts.js').Help|null} */
  let help = null;
  let chosen = 0;
  let stirred = 1;
  let calm = false;
  /** The lean on the screen is the one a resting hand shows, not a finger's. */
  let handLeans = false;
  /** Who waits for the end of a rest. @type {{ left: number, resolve: (v?: unknown) => void }[]} */
  let resting = [];
  /** The picture of the last frame. @type {ReturnType<typeof frameOf>} */
  let frame = { poses: new Map(), springs: [0, 0], hatches: [] };

  const stir = (seconds = 0.5) => { stirred = Math.max(stirred, seconds); };

  /** What help points at, as a point for Pip to look at. */
  function pointedAt() {
    if (!made || !help || 'back' in help) return null;
    const way = 'way' in help ? help.way : help.push.way;
    return arrowAt(made.layout, { way, side: 'push' in help ? help.push.side : 0 });
  }

  /** Everybody, the lamps, the mushrooms and the signs, as they are now. */
  function paint() {
    if (!made || !state) return;
    const { hill, layout, crew } = made;
    const move = moves.current;
    frame = frameOf({ layout, crew, state }, { lean, move, guard });
    const { poses, springs } = frame;
    guard.safely('cheer', () => cheer.apply(poses));
    guard.safely('sleep', () => {
      if (sleep.apply(poses, { pipId: cast.pipId, outside: state.out, calm })) cast.pip?.setPose(null);
    });
    guard.safely('react', () => reactions.apply(poses, calm));
    guard.safely('host', () => host.apply(poses, {
      pipId: cast.pipId, popped: move?.turn[move.backwards ? 'came' : 'popped'], pointed: pointedAt(), outside: layout.outside[0],
    }));
    guard.safely('cast', () => cast.place(poses));
    const front = scenery.front;
    guard.safely('hill', () => {
      front?.press(0, springs[0]);
      front?.press(1, springs[1]);
      front?.lamps(move ? lampsBetween(hill, move.from, move.to, move.t >= move.shoveAt)
        : lampsOf(hill, state, lean.peek?.ok ? lean.peek.closed : []));
    });
    guard.safely('signs', () => things.show({
      layout, quiet: Boolean(move), held: lean.push, comes: Boolean(lean.peek?.ok), help, outside: state.out.length, chosen,
      hand: teach.sign(layout),
    }));
    guard.safely('pins', () => pins.paint({ layout, crew, state: /** @type {State} */ (state), calm, move, held: lean.push, peek: lean.peek }));
  }

  function finish() {
    const done = moves.finish();
    rush.stop();
    if (!done || !made) return;
    state = done.to;
    if (!done.backwards) {
      cheer.closed(made.hill, state, done.turn.closed);
      festive.closed(made, done.turn.closed, calm);
    }
    paint();
    stir();
    done.resolve();
  }

  /** Nothing is held, pointed at or celebrated any more. */
  function quiet() {
    handLeans = false;
    lean.clear();
    reactions.clear();
    cheer.stop();
    teach.show(null);
    help = null;
  }

  /** @param {Turn} turn @param {boolean} backwards @param {OnCue} [onCue] */
  function run(turn, backwards, onCue = () => {}) {
    finish();
    if (!made || !state) return Promise.resolve();
    // Who leaned under the finger sets off from there.
    const from = lean.active ? lean.poses(made.layout, state, made.crew) : undefined;
    quiet();
    const { level, layout } = made;
    const heard = effects.dust({ layout, turn, backwards, calm: () => calm, onCue });
    const playing = moves.start(made, turn, { backwards, calm, from, onCue: heard });
    guard.safely('signs', () => things.turn(turn, moves.story()));
    for (const idea of BOARD_IDEAS) {
      if (idea.turn && idea.uses(level)) guard.safely(idea.name, () => idea.turn?.(turn, moves.story(), level));
    }
    paint();
    stir(moves.current?.plan.end);
    return playing;
  }

  /** @param {import('../../contracts.js').Level} level @param {State} next
   *  @param {import('../../contracts.js').Place} place */
  function load(level, next, place) {
    finish();
    guard.reset();
    quiet();
    effects.clear();
    festive.clear();
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const crew = crewOf(level);
    scenery.show(place, level, layout);
    cast.load(level, crew);
    things.load(level, layout);
    pins.load(layout);
    made = { level, hill, layout, crew };
    state = next;
    chosen = 0;
    engine.setBackground(place.sky.low);
    fit.frame(layout, extentOf(level, layout));
    paint();
    cast.update(0);
    engine.compile?.(); // also what shows later, or a program is made in mid-play
    stir(1);
  }

  const under = (x, y) => {
    if (!made || !state) return null;
    const pip = state.out.indexOf(cast.pipId);
    const reach = FINGER_PX / 2 / (fit.toScreen(1, 0, 0).x - fit.toScreen(0, 0, 0).x);
    return targetAt(made.layout, (z) => fit.toPlane(x, y, z), { outside: state.out.length, pip: pip < 0 ? null : pip, reach });
  };

  const deps = { engine, scenery, cast, things };

  return {
    load,
    show(next) {
      finish();
      quiet();
      effects.clear();
      festive.clear();
      state = next;
      paint();
      stir();
    },
    play: (turn, onCue) => run(turn, false, onCue),
    back: (turn, onCue) => run(turn, true, onCue),
    finish,
    hurry() {
      const move = moves.current;
      if (move) rush.start(move.plan.end - move.t);
    },
    get hurrying() { return rush.on; },
    lean(push, peek) {
      if (push) {
        finish();
        reactions.clear();
        cheer.stop();
      }
      handLeans = false;
      lean.set(push, peek, calm);
      paint();
      stir();
    },
    refuse(push, why) {
      finish();
      if (!made || !state) return;
      lean.set(null);
      cheer.stop();
      const { spots } = made.hill.ways[push.way];
      // The badger would be the one to come out: it looks out of the far end first.
      const id = why === 'badger' ? state.spots[push.side ? spots[0] : spots[spots.length - 1]]
        : state.out[why === 'queue' ? 0 : push.who ?? 0];
      if (why === 'queue') reactions.wave(id);
      else if (id === cast.pipId && state.out.includes(id)) cast.pip?.setPose('shake');
      else reactions.no(id, why === 'badger' ? 1 - 2 * push.side : 0);
      things.refuse(push);
      paint();
      stir(1.5);
    },
    choose(who) {
      if (!made || !state) return;
      if (state.out.length > 1) chosen = who;
      const id = state.out[state.out.length > 1 ? who : 0];
      if (id === cast.pipId) cast.pip?.perk();
      else reactions.wave(id);
      paint();
      stir(1);
    },
    at: under,
    /** A finger on nothing of the game may still find something on the hill that answers. */
    poke(x, y) {
      const on = under(x, y);
      if (on) { if (cast.poke(on, state?.out)) stir(1.5); return false; }
      let answered = false;
      guard.safely('hill', () => { answered = Boolean(scenery.front?.tap?.((z) => fit.toPlane(x, y, z))); });
      if (answered) stir(2);
      return answered;
    },
    /** The one outside goes along with a finger that drags, as a face. */
    carry(who, x = 0, y = 0) {
      if (!made || !state) return;
      pins.carry(who === null ? null : { at: fit.toPlane(x, y, CARRY_Z), who: made.crew[state.out[who]] }, calm);
      stir();
    },
    help(next) {
      help = next;
      paint();
      stir(1.5);
    },
    /** A hand that rests shows what a finger that rests would: everybody leans. */
    hand(at) {
      teach.show(at);
      const rests = at && 'push' in at && at.rest && made && state ? at.push : null;
      if (rests && made && state) {
        finish();
        cheer.stop();
        lean.set(rests, peekOf(made.hill, state, rests), calm);
      } else if (handLeans) lean.set(null, undefined, calm);
      handLeans = Boolean(rests);
      paint();
      stir();
    },
    party() {
      if (!made || !state) return;
      finish();
      lean.clear();
      const outside = state.out.includes(cast.pipId);
      cheer.party(made.crew, { ...state, out: state.out.filter((id) => id !== cast.pipId) });
      if (outside) cast.pip?.setPose('cheer');
      festive.party(made, calm);
      stir(6);
    },
    arrive() {
      stir();
      return fit.arrive(calm);
    },
    rest() {
      if (!sleep.asleep) cast.pip?.setPose('wave');
      stir(REST_S + 0.5);
      return new Promise((resolve) => { resting.push({ left: calm ? REST_CALM_S : REST_S, resolve }); });
    },
    screenOf(what) {
      if (!made || !state) return { x: 0, y: 0 };
      return fit.toScreen(...pointOf({ layout: made.layout, out: state.out, pipId: cast.pipId, poses: frame.poses }, what));
    },
    get step() {
      return made ? fit.toScreen(COLUMN, 0, 0).x - fit.toScreen(0, 0, 0).x : 0;
    },
    prepare: (level, place) => prepareSteps(deps, place, level),
    ahead: (place, level) => prepareSteps(deps, place, level),
    rehearse: (level, next, place) => rehearseSteps(engine, [
      () => scenery.show(place, level, layoutOf(readLevel(level))),
      () => cast.load(level, crewOf(level)),
      () => things.load(level, layoutOf(readLevel(level))),
      () => load(level, next, place),
    ]),
    setCalm(next) {
      calm = next;
      cast.setCalm(next);
      if (calm) {
        effects.clear();
        festive.clear();
      }
      paint();
      stir();
    },
    setExtraClear(on) { engine.setExtraClear?.(on); festive.setExtraClear(on); scenery.setExtraClear(on); stir(); },
    setQuality(preset) {
      engine.setQuality(preset);
      stir();
    },
    setInsets(insets, glide = false) {
      festive.move(() => fit.setInsets(insets), glide && !calm);
      stir();
    },
    pipMood(mood) {
      if (!sleep.asleep) cast.pip?.setPose(mood);
      host.mood(mood);
      stir(mood === 'talk' ? 2.6 : 1);
    },
    update(dt) {
      stirred = Math.max(0, stirred - dt);
      fit.step(dt);
      for (const one of resting) one.left -= dt;
      for (const one of resting.filter((each) => each.left <= 0)) one.resolve();
      resting = resting.filter((each) => each.left > 0);
      if (!made || !state) return;
      lean.step(dt, calm);
      reactions.step(dt);
      cheer.step(dt);
      sleep.step(dt);
      host.step(dt);
      if (moves.step(rush.step(dt))) finish();
      else paint();
      // Set first, then move: what was asked is on the screen in this frame.
      guard.safely('hill', () => scenery.front?.update?.(dt, calm));
      guard.safely('cast', () => cast.update(dt, lean.active || pins.carrying));
      guard.safely('signs', () => things.update(frame, /** @type {State} */ (state), dt, calm));
      guard.safely('effects', () => effects.update(dt));
      guard.safely('party', () => festive.update(dt));
      pins.update(dt, calm);
    },
    get lively() {
      return Boolean(moves.current) || stirred > 0 || cheer.active || reactions.active || fit.moving
        || effects.active || festive.active || pins.busy || Boolean(cast.pip?.busy);
    },
    get calm() { return calm; },
    stir,
    dispose() {
      finish();
      for (const one of resting) one.resolve();
      resting = [];
      scenery.dispose();
      cast.dispose();
      things.dispose();
      effects.dispose();
      festive.dispose();
      pins.dispose();
      engine.scene.remove(root);
    },
  };
}
