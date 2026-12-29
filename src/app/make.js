/**
 * @file A hill of one's own (docs/design.md section 9): the list of six, the maker on the real
 * board, the shaking behind the little doors, and playing it. Everything is kept at once, and
 * nothing of it counts.
 */

import { arrivals, departures, emptyHill, endOf, extraOf, familyIn, HILLS, MOST_TUNNELS, FEWEST_TUNNELS, columnsOf, moveIn, putExtra, ready, resize, tunnels } from '../core/own-hill.js';
import { createShake, planFor } from '../core/own-shake.js';
import { createDoors } from '../render/scene/doors.js';
import { FAMILIES, familyOfLetter } from '../shared/hill.js';
import { COLUMN } from '../shared/layout.js';
import { PARTS } from '../shared/campaign.js';
import { limitReached } from '../shared/play-time.js';
import { createMakeUi } from '../ui/make/index.js';
import { guard } from 'pips-engine/app/guard.js';
import { createOwnLevels } from './own-board.js';
import { createOwnWalks } from './own-walks.js';

/** @typedef {import('../contracts.js').OwnHill} OwnHill */
/** @typedef {'shaft'|'mouse'|'badger'} Extra */

/** From which level on there is more to build with. */
const EXTRAS = /** @type {const} */ ([['shaft', 31], ['mouse', 61], ['badger', 81]]);
const FOUR_TUNNELS = 41;
/** The doors: when they are shut, how long they rumble at least, and when they are gone again. */
const SHUT_S = 0.45;
const RUMBLE_S = 1.7;
const OPEN_S = 0.6;
/** When the hill giggles. */
const GIGGLES = [0.6, 0.85, 1.25];
/** Milliseconds a frame for the shaking. */
const SHAKE_MS = 4;

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {{ push(kind: string, onBack: () => void): () => void }} deps.back
 * @param {ReturnType<typeof import('./level-stage.js').createLevelStage>} deps.stage
 * @param {() => ReturnType<typeof import('./state.js').createState>} deps.state
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {readonly import('../contracts.js').Level[]} deps.levels
 * @param {(name: import('../contracts.js').PlaceName) => import('../contracts.js').Place} deps.placeFor
 * @param {() => void} deps.onBoard the board is to be seen
 * @param {() => void} deps.onPaper a screen of paper lies over it
 * @param {() => void} deps.onClose back to where the child came from
 * @param {(again: () => void) => void} deps.onTired today's time is used up
 */
export function createMake({ root, back, stage, state, audio, levels, placeFor, onBoard, onPaper, onClose, onTired }) {
  const ui = createMakeUi(root);
  const own = createOwnLevels(placeFor);
  const sound = (name, detail) => guard(() => audio.sfx(name, detail));

  /** The six places, the maker on one of them, or one being played. @type {'list'|'maker'|'play'|null} */
  let where = null;
  let slot = 0;
  /** @type {OwnHill} */
  let hill = emptyHill('meadow');
  let tool = 'rabbit';
  /** Hills emptied in this visit, to be put back. @type {Map<number, OwnHill>} */
  const taken = new Map();
  /** @type {ReturnType<ReturnType<typeof createMakeUi>['maker']>|null} */
  let maker = null;
  /** @type {any} */
  let list = null;
  /** @type {ReturnType<typeof createDoors>|null} */
  let doors = null;
  /** @type {{ t: number, giggles: number, shaker: ReturnType<typeof createShake>|null, opened: number,
   *  plan: import('../contracts.js').Push[] }|null} */
  let shaking = null;
  const leave = { list: () => {}, maker: () => {}, play: () => {} };
  /** @type {ReturnType<typeof createOwnWalks>|null} */
  let walks = null;
  let shakes = 0;

  const save = () => state().save;
  /** Today's time is used up: what was asked for waits for a grown-up. @param {() => void} again */
  function rests(again) {
    if (!limitReached(save())) return false;
    onTired(again);
    return true;
  }
  const reached = () => Math.max(0, ...save().solved);
  /** The levels the child has seen: those up to the highest solved one, and the next. */
  const met = () => levels.filter((level) => level.id <= reached() + 1);
  const families = () => {
    const seen = new Set(met().flatMap((level) => [...level.rows.join(''), ...level.out ?? '']).map(familyOfLetter));
    return FAMILIES.filter((family) => seen.has(family));
  };
  const places = () => {
    const seen = new Set(met().map((level) => level.place));
    return [...new Set(PARTS)].filter((place) => seen.has(place));
  };
  const extras = () => EXTRAS.filter(([, from]) => reached() >= from).map(([name]) => name);
  const most = () => (reached() >= FOUR_TUNNELS ? MOST_TUNNELS : MOST_TUNNELS - 1);

  function keep(next) {
    const hills = [...save().hills];
    hills[slot] = next;
    state().change({ hills });
  }

  function view() {
    return {
      tool,
      families: families(),
      extras: extras(),
      extra: extraOf(hill),
      rows: hill.rows.map((row, r) => ({
        who: familyIn(row) === '_' ? null : familyOfLetter(familyIn(row)),
        ends: /** @type {[string|null, string|null]} */ ([endOf(hill, r, 0), endOf(hill, r, 1)]),
      })),
      canAdd: hill.rows.length < most(),
      canRemove: hill.rows.length > FEWEST_TUNNELS,
      ready: ready(hill),
      mixed: hill.mix !== undefined,
      places: places().length > 1,
    };
  }

  /** The buttons over the tunnels, where the board has its mouths now. */
  function lay() {
    const board = stage.stage?.board;
    if (!board || !maker) return;
    maker.lay(hill.rows.map((_, way) => ({ left: board.screenOf({ way, side: 0 }), right: board.screenOf({ way, side: 1 }) })));
  }

  /** The hill as it was built, on the board. Who is in the way leaves, those who are new walk in.
   *  @param {ReturnType<typeof arrivals>} [coming] @param {number[]} [going] spots of the hill that is shown */
  function draw(coming = [], going = []) {
    const { board } = /** @type {NonNullable<typeof stage.stage>} */ (stage.stage);
    const made = own.of(hill);
    walks?.show(board, made, { coming, going }, {
      load() {
        maker?.update(view());
        board.setInsets(maker.insets());
        board.load(made.level, made.state, made.place);
        doors?.hang(made.layout);
        lay();
      },
      // The buttons on the ends stand where the walkers go in: they step back meanwhile.
      walking: (on) => maker?.walking(on),
    });
  }

  /** The child changed something. @param {OwnHill} next */
  function change(next) {
    if (next === hill) return false;
    const coming = arrivals(hill, next);
    const going = departures(hill, next);
    hill = { ...next, changed: Date.now() };
    keep(hill);
    draw(coming, going);
    return true;
  }

  /** The extra to a tunnel; where it sits already, it goes again. A key walks it along. */
  function sit(/** @type {Extra} */ extra, /** @type {number} */ r, /** @type {number|null} */ x) {
    const columns = columnsOf(hill.rows[r]);
    const at = (/** @type {OwnHill} */ of) => (extra === 'shaft' ? of.shaft : [...of.rows[r]].findIndex((c) => c === (extra === 'mouse' ? '*' : '#')));
    const now = extraOf(hill) === extra ? at(hill) ?? -1 : -1;
    let column = columns[0];
    if (x !== null) {
      const board = /** @type {NonNullable<typeof stage.stage>} */ (stage.stage).board;
      const [left, right] = [board.screenOf({ way: r, side: 0 }), board.screenOf({ way: r, side: 1 })];
      const { mouths } = own.of(hill).layout;
      const world = mouths[r][0][0] + ((x - left.x) / (right.x - left.x)) * (mouths[r][1][0] - mouths[r][0][0]);
      column = Math.max(0, Math.min(3, Math.round(world / COLUMN + 1.5)));
    } else if (columns.includes(now)) column = columns[columns.indexOf(now) + 1] ?? -1;
    const next = column < 0 ? putExtra(hill, null) : putExtra(hill, extra, r, column);
    return change(now >= 0 && at(next) === now ? putExtra(hill, null) : next);
  }

  function tapTunnel(r, x) {
    if (tool === 'shaft' || tool === 'mouse' || tool === 'badger') {
      if (sit(tool, r, x)) sound('lean');
      return;
    }
    if (!change(moveIn(hill, r, /** @type {any} */ (tool)))) sound('pop', { animal: /** @type {any} */ (tool) });
  }

  /** Play what was shaken before. */
  function playKept() {
    if (!rests(playKept)) play(planFor(own.of(hill, { code: hill.mix }).level));
  }

  function openMaker() {
    const ready_ = stage.open();
    if (!ready_) return false;
    where = 'maker';
    onBoard();
    ready_.input.setEnabled(false);
    if (!doors) {
      const { engine } = /** @type {any} */ (stage);
      doors = createDoors(engine.preset);
      walks = createOwnWalks(engine.preset, sound);
      engine.scene.add(doors.object, walks.object);
    }
    const made = ui.maker({
      back: () => closeMaker(),
      place() {
        const all = places();
        const next = all[(all.indexOf(hill.place) + 1) % all.length];
        if (next === hill.place) return;
        hill = { ...hill, place: next, changed: Date.now() };
        keep(hill);
        draw();
        guard(() => audio.scene(next));
      },
      tool(name) {
        tool = name;
        maker?.update(view());
        sound(FAMILIES.includes(/** @type {any} */ (name)) ? 'pop' : 'button', { animal: /** @type {any} */ (name) });
      },
      tunnel: tapTunnel,
      end(r, side) {
        if (change(resize(hill, r, side))) sound('lean');
      },
      rows(by) {
        if (by > 0 && hill.rows.length >= most()) return;
        if (change(tunnels(hill, by))) sound('lean');
      },
      shake,
      play: playKept,
    });
    maker = made;
    guard(() => audio.scene(hill.place));
    draw();
    return true;
  }

  function edit(at) {
    slot = at;
    const kept = save().hills[at];
    const all = places();
    hill = kept ?? emptyHill(all[all.length - 1] ?? 'meadow');
    if (!families().includes(/** @type {any} */ (tool)) && !extras().includes(/** @type {any} */ (tool))) tool = families()[0];
    list = null;
    if (openMaker()) leave.maker = back.push('make', () => closeMaker(true));
    else showList(at);
  }

  function closeMaker(byBack = false) {
    if (!byBack) leave.maker();
    shaking = null;
    doors?.clear();
    walks?.clear();
    guard(() => stage.stage?.board.finish());
    maker = null;
    showList(slot);
  }

  function shake() {
    if (shaking || rests(shake)) return;
    if (!ready(hill)) {
      maker?.hint();
      return;
    }
    shakes += 1;
    const { board } = /** @type {NonNullable<typeof stage.stage>} */ (stage.stage);
    // What walks in now stands in its place before the doors close.
    walks?.finish();
    board.finish();
    doors.close(board.calm);
    maker.busy(true);
    sound('lean');
    shaking = { t: 0, giggles: 0, opened: 0, plan: [], shaker: createShake(hill, hill.shakes + 1, Date.now() + shakes) };
  }

  /** The doors are shut and rumble; behind them the shaken hill takes the place of the built one. */
  function rumble(dt) {
    const { board } = /** @type {NonNullable<typeof stage.stage>} */ (stage.stage);
    shaking.t += dt;
    board.stir(0.3);
    const { shaker, t } = shaking;
    if (!shaker) {
      if (t - shaking.opened >= OPEN_S) {
        const { plan } = shaking;
        shaking = null;
        play(plan);
      }
      return;
    }
    const done = shaker.run(SHAKE_MS);
    doors.shake(t >= SHUT_S);
    const all = families();
    while (shaking.giggles < GIGGLES.length && t >= GIGGLES[shaking.giggles]) {
      sound('pop', { animal: all[(shakes + shaking.giggles) % all.length] });
      shaking.giggles += 1;
    }
    if (!done || t < RUMBLE_S) return;
    const { code, plan } = /** @type {import('../core/own-shake.js').Mix} */ (shaker.result);
    hill = { ...hill, mix: code, shakes: Math.min(3, hill.shakes + 1), changed: Date.now() };
    keep(hill);
    const made = own.of(hill, { code });
    board.load(made.level, made.state, made.place);
    doors.open(board.calm);
    sound('bounce');
    Object.assign(shaking, { shaker: null, opened: t, plan });
  }

  /** The shaken hill on the ordinary play screen. */
  function play(plan) {
    const ready_ = stage.open();
    if (!ready_) return;
    const made = own.of(hill, { code: hill.mix, plan });
    walks?.clear();
    leave.maker();
    maker = null;
    ui.close();
    where = 'play';
    ready_.input.setEnabled(true);
    leave.play = back.push('own', () => closePlay(true));
    ready_.game.playOwn(made.level, {
      place: made.place,
      tired: () => limitReached(save()),
      onLeave: () => closePlay(),
      onShake() {
        closePlay();
        shake();
      },
    });
  }

  /** From playing back to the maker, where the hill stands as it was built. */
  function closePlay(byBack = false) {
    if (!byBack) leave.play();
    stage.stage?.input.setEnabled(false);
    stage.stage?.game.close();
    if (openMaker()) leave.maker = back.push('make', () => closeMaker(true));
    else showList(slot);
  }

  function showList(focus = 0) {
    where = 'list';
    onPaper();
    guard(() => audio.scene('menu'));
    list = ui.list({
      back: () => close(),
      open: edit,
      empty(at) {
        const kept = save().hills[at];
        if (!kept) return;
        taken.set(at, kept);
        slot = at;
        keep(null);
        sound('undo');
        showList(at);
      },
      restore(at) {
        const kept = taken.get(at);
        if (!kept) return;
        taken.delete(at);
        slot = at;
        keep({ ...kept, changed: Date.now() });
        showList(at);
      },
    });
    list.show(Array.from({ length: HILLS }, (_, i) => save().hills[i] ?? null), new Set(taken.keys()));
    list.first(focus).focus({ preventScroll: true });
  }

  function close(byBack = false) {
    if (!byBack) leave.list();
    where = null;
    taken.clear();
    ui.close();
    list = null;
    onClose();
  }

  return {
    open() {
      leave.list = back.push('mine', () => close(true));
      showList();
    },
    /** Once a frame. @param {number} dt */
    update(dt) {
      if (where !== 'maker') return;
      doors?.update(dt);
      walks?.update(dt, Boolean(stage.stage?.board.calm));
      if (doors?.moving || walks?.moving) stage.stage?.board.stir(0.2);
      if (shaking) rumble(dt);
    },
    relayout() {
      if (where !== 'maker' || !maker) return;
      stage.stage?.board.setInsets(maker.insets());
      lay();
    },
    /** The maker is open: time that counts as play. */
    get running() { return where === 'maker'; },
  };
}
