/**
 * @file The board of a level. A stand-in from package A0 with the whole interface
 * of contracts.js, so that the game can be played before the real one is there.
 * Everybody moves in straight lines, as `render/travel/` says. Package B1 makes
 * the board (docs/plan.md).
 */

import { Group } from 'three';
import { rightHomes } from '../../core/rules.js';
import { crewOf, readLevel } from '../../shared/hill.js';
import { COLUMN, layoutOf } from '../../shared/layout.js';
import { createAnimals, createMarks } from '../figures/index.js';
import { freeScenery } from '../places/index.js';
import { createPip } from '../pip/Pip.js';
import { leanOf, planBack, planPush, restOf } from '../travel/index.js';
import { AIM, arrowsOf, targetAt, wayPoint } from './targets.js';
import { createView } from './view.js';

/** Seconds until a lean is all the way there, and how long a refusal shakes. */
const LEAN_S = 0.15;
const SHAKE_S = 0.5;
/** Pip is made for a flat floor of another size: this fits him into a tunnel. */
const PIP_SIZE = 0.72;

/** @typedef {import('../../contracts.js').Board} Board */
/** @typedef {import('../../contracts.js').State} State */
/** @typedef {import('../../contracts.js').Push} Push */
/** @typedef {(cue: import('../../contracts.js').Cue, detail?: import('../../contracts.js').CueDetail) => void} OnCue */

/** @param {import('../../contracts.js').Engine} engine @returns {Board} */
export function createBoard(engine) {
  const root = new Group();
  engine.scene.add(root);
  const marks = createMarks({ preset: engine.preset });
  const pip = createPip({ preset: engine.preset });
  const pipHolder = new Group();
  pipHolder.add(pip.group);
  pipHolder.scale.setScalar(PIP_SIZE);
  root.add(marks.object, pipHolder);
  const view = createView(engine);

  /** What a level is made of on the screen. */
  let made = null;
  /** @type {State|null} */
  let state = null;
  /** A push or a step back that plays. */
  let move = null;
  /** A finger on a way in. */
  let leaning = null;
  let shake = null;
  let pointed = null;
  let shown = null;
  let chosen = 0;
  let cheering = 0;
  let stirred = 1;
  let calm = false;

  const stir = (seconds = 0.5) => { stirred = Math.max(stirred, seconds); };

  function drop() {
    if (!made) return;
    root.remove(made.scenery, made.front.object, made.animals.object);
    freeScenery(made.scenery);
    made.front.dispose();
    made.animals.dispose();
    made = null;
  }

  function place(id, pose) {
    if (id !== made.pipId) return made.animals.set(id, pose);
    const s = 1 / PIP_SIZE;
    pip.pose?.({ ...pose, x: pose.x * s, y: pose.y * s, z: pose.z * s });
    made.pipAt = [pose.x, pose.y, pose.z];
    return undefined;
  }

  /** The signs: the ways in, who is chosen, what help and the hand point at. */
  function signs() {
    const { layout, arrows } = made;
    const kindOf = ({ way, side }) => {
      if (leaning && leaning.push.way === way && leaning.push.side === side) return 'on';
      if (pointed && 'step' in pointed) {
        if (pointed.step === 1 && pointed.way === way) return 'help';
        if (pointed.step > 1 && 'push' in pointed && pointed.push.way === way && pointed.push.side === side) return 'help';
      }
      return 'soft';
    };
    let hand = null;
    if (shown) {
      const at = 'push' in shown ? wayPoint(layout, shown.push) : [layout.outside[shown.who][0], layout.lawn + AIM, 1.5];
      hand = { at: /** @type {[number, number, number]} */ ([at[0], at[1], at[2] + 0.4]), rest: 'push' in shown && shown.rest };
    }
    marks.set({
      arrows: move ? [] : arrows.map((arrow) => ({ at: arrow.at, way: arrow.points, kind: kindOf(arrow) })),
      ring: !move && state.out.length > 1 ? layout.outside[chosen] : null,
      hand,
    });
  }

  /** How bright each home is: on when right, half when a finger would make it right. */
  function lamps() {
    const { hill, front } = made;
    const right = rightHomes(hill, state);
    const closing = leaning?.peek?.ok ? leaning.peek.closed : [];
    front.lamps(hill.homes.map((_, i) => (right.includes(i) ? 1 : closing.includes(i) ? 0.5 : 0)));
  }

  /** Everybody where they are in this picture. */
  function paint() {
    if (!made) return;
    const { layout, crew } = made;
    let poses;
    let springs = [0, 0];
    if (move) ({ poses, springs } = move.plan.sample(move.t));
    else if (leaning) poses = leanOf(layout, leaning.push, leaning.k, { crew, state });
    else poses = restOf(layout, state, { crew });
    for (const [id, pose] of poses) {
      if (cheering > 0 && !calm) place(id, { ...pose, how: 'cheer', k: Math.abs(Math.sin(cheering * 7 + id)) });
      else if (shake && shake.id === id) place(id, { ...pose, x: pose.x + Math.sin(shake.left * 30) * 0.06 });
      else place(id, pose);
    }
    made.front.press(0, springs[0]);
    made.front.press(1, springs[1]);
    lamps();
    signs();
  }

  function finish() {
    if (!move) return;
    const { resolve } = move;
    state = move.to;
    move = null;
    paint();
    stir();
    resolve();
  }

  /** @param {import('../../contracts.js').Turn} turn @param {boolean} backwards @param {OnCue} [onCue] */
  function run(turn, backwards, onCue = () => {}) {
    finish();
    leaning = null;
    pointed = null;
    shown = null;
    const plan = (backwards ? planBack : planPush)(made.layout, turn, { crew: made.crew, calm });
    return new Promise((resolve) => {
      move = {
        plan, t: 0, cues: [...plan.cues], onCue, resolve: () => resolve(undefined),
        to: backwards ? turn.before : turn.state,
      };
      // What the push brought is heard at its end.
      if (!backwards && turn.closed.length) {
        move.cues.push({ at: plan.end, cue: 'home', detail: { count: rightHomes(made.hill, turn.state).length } });
      }
      else if (!backwards && turn.opened.length) move.cues.push({ at: plan.end, cue: 'open' });
      stir(plan.end);
    });
  }

  function load(level, next, at) {
    finish();
    drop();
    const hill = readLevel(level);
    const layout = layoutOf(hill);
    const crew = crewOf(level);
    const scenery = at.build(engine.preset);
    const front = at.front(layout, engine.preset);
    const animals = createAnimals(crew, { preset: engine.preset });
    root.add(scenery, front.object, animals.object);
    const pipId = crew.findIndex((figure) => figure.animal === 'pip');
    made = { level, hill, layout, crew, scenery, front, animals, pipId, pipAt: layout.outside[0], arrows: arrowsOf(layout) };
    pipHolder.visible = pipId >= 0;
    state = next;
    leaning = null;
    shake = null;
    pointed = null;
    shown = null;
    chosen = 0;
    cheering = 0;
    engine.setBackground(at.sky.low);
    view.frame(layout);
    paint();
    stir(1);
  }

  return {
    load,
    show(next) {
      finish();
      state = next;
      leaning = null;
      paint();
      stir();
    },
    play: (turn, onCue) => run(turn, false, onCue),
    back: (turn, onCue) => run(turn, true, onCue),
    finish,
    lean(push, peek) {
      if (push) leaning = { push, peek, k: leaning && leaning.push.way === push.way && leaning.push.side === push.side ? leaning.k : 0 };
      else leaning = null;
      paint();
      stir();
    },
    refuse(push) {
      const { spots } = made.hill.ways[push.way];
      shake = { id: state.spots[push.side ? spots[0] : spots.at(-1)], left: SHAKE_S };
      leaning = null;
      stir(SHAKE_S);
    },
    choose(who) {
      if (state.out.length > 1) chosen = who;
      else pip.perk();
      paint();
      stir();
    },
    at(x, y) {
      if (!made) return null;
      const pipPlace = state.out.indexOf(made.pipId);
      return targetAt(made.layout, (z) => view.toPlane(x, y, z), { outside: state.out.length, pip: pipPlace < 0 ? null : pipPlace });
    },
    help(help) {
      pointed = help;
      paint();
      stir();
    },
    hand(at) {
      shown = at;
      paint();
      stir();
    },
    party() {
      pip.setPose('cheer');
      cheering = 2.5;
      stir(3);
    },
    arrive() {
      stir();
      return Promise.resolve();
    },
    rest: () => Promise.resolve(),
    screenOf(what) {
      if (!made) return { x: 0, y: 0 };
      let at;
      if ('way' in what) at = wayPoint(made.layout, what);
      else {
        const [x, y, z] = 'who' in what ? made.layout.outside[what.who] : made.pipAt;
        at = [x, y + AIM, z];
      }
      return view.toScreen(at[0], at[1], at[2]);
    },
    get step() {
      return made ? view.toScreen(COLUMN, 0, 0).x - view.toScreen(0, 0, 0).x : 0;
    },
    prepare: () => [],
    ahead: () => [],
    /** Each mesh of the level drawn once, seen by nobody (engine/warm.js).
     * @yields {() => unknown} */
    *rehearse(level, next, at) {
      yield () => load(level, next, at);
      for (const mesh of engine.scene.getObjectsByProperty('isMesh', true)) yield () => engine.warm?.(mesh);
    },
    setCalm(next) {
      calm = next;
      pip.setCalm(next);
      stir();
    },
    setQuality(preset) {
      engine.setQuality(preset);
      stir();
    },
    setInsets(insets) {
      view.setInsets(insets);
      stir();
    },
    pipMood(mood) {
      pip.setPose(mood);
      stir();
    },
    update(dt) {
      stirred = Math.max(0, stirred - dt);
      view.check();
      pip.update(dt);
      marks.update(dt);
      if (!made) return;
      made.animals.update(dt, calm);
      if (leaning) leaning.k = calm ? 1 : Math.min(1, leaning.k + dt / LEAN_S);
      if (shake) {
        shake.left -= dt;
        if (shake.left <= 0) shake = null;
      }
      if (cheering > 0) cheering = Math.max(0, cheering - dt);
      if (move) {
        move.t += dt;
        for (const cue of move.cues.filter((one) => one.at <= move.t)) move.onCue(cue.cue, cue.detail);
        move.cues = move.cues.filter((one) => one.at > move.t);
        if (move.t >= move.plan.end) {
          finish();
          return;
        }
      }
      paint();
    },
    get lively() { return Boolean(move) || stirred > 0 || cheering > 0 || pip.busy; },
    get calm() { return calm; },
    stir,
    dispose() {
      drop();
      marks.dispose();
      pip.dispose();
      engine.scene.remove(root);
    },
  };
}
