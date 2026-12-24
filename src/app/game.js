/**
 * @file The game screen: it connects the session (what happens), the board (the
 * picture), the play buttons and the sound. The rules are always ahead of the
 * picture, so a finger is answered at once: what still moves stands still where
 * the state says first (docs/architecture.md section 1). A broken animation or
 * sound never ends a level.
 */

import { createVisit } from '../core/feats.js';
import { keyOf } from '../core/rules.js';
import { createSession } from '../core/session.js';
import { isOpen, levelAt, nextLevel, PARTS } from '../shared/campaign.js';
import { readInsets } from '../ui/base/layout.js';
import { createPlayUi } from '../ui/play/index.js';
import { createEnding } from './ending.js';
import { guard, waited } from './guard.js';
import { createPlaceAhead } from './place-ahead.js';
import { createTouch } from './touch.js';

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Session} Session */
/** @typedef {import('../contracts.js').Push} Push */

/** Milliseconds a frame for the search for help. */
const LOOK_MS = 4;

/** The room the buttons take, and what a card asks for on top of that. */
function widest(insets, covers) {
  const side = (name) => Math.max(insets[name], covers?.[name] ?? 0);
  return { top: side('top'), right: side('right'), bottom: side('bottom'), left: side('left') };
}

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {import('../contracts.js').Board} deps.board
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {readonly Level[]} deps.levels
 * @param {(name: import('../contracts.js').PlaceName) => import('../contracts.js').Place} deps.placeFor
 * @param {(levelId: number, moments: string[]) => { isNew: boolean, earned: import('../contracts.js').Earned|null }} deps.onSolved
 * @param {() => number[]} deps.solved
 * @param {() => import('../contracts.js').Rest} deps.restNow counts a solved level
 * @param {(granted: () => void) => void} deps.onMoreTime
 * @param {() => boolean} deps.leftHanded
 * @param {(idea: string) => number} deps.known
 * @param {(idea: string, times: number) => void} deps.onKnown
 * @param {() => void} deps.onHome
 * @param {() => void} deps.onMap
 * @param {() => void} [deps.releaseFingers]
 * @param {import('../contracts.js').PlayCallbacks['showPart']} [deps.showPart] the picture at the end of a part
 * @param {typeof createPlayUi} [deps.createUi] a test passes its own, so that it needs no page
 * @param {typeof readInsets} [deps.insets] likewise
 * @param {Parameters<typeof createPlaceAhead>[0]['run']} [deps.prepareAhead] likewise
 */
export function createGame({
  root, board, audio, reader, levels, placeFor, onSolved, solved, restNow, onMoreTime, leftHanded,
  known, onKnown, onHome, onMap, showPart, releaseFingers = () => {}, createUi = createPlayUi, insets = readInsets, prepareAhead,
}) {
  /** @type {Level|null} */
  let level = null;
  /** The level on the screen: its session, what counts for a treasure, the positions it has had, and
   *  who of the two outside goes in next.
   *  @type {{ session: Session, visit: ReturnType<typeof createVisit>, seen: Set<string>, who: 0|1 } | null} */
  let play = null;
  /** Levels that were left half way, so that they go on where they were. */
  const left = new Map();
  let done = false;
  /** A push whose picture is still running. */
  let turning = null;
  /** A step back whose picture is still running. */
  let stepping = false;
  /** Counts up at every change of level, so that what was on its way knows that it is over. */
  let run = 0;

  const sound = (name, detail) => guard(() => audio.sfx(name, detail));
  const ahead = createPlaceAhead({ board, levels, placeFor, run: prepareAhead });
  const ending = createEnding({ board, ui: () => ui, sound, live: levels.length, onSolved, solved, restNow });

  /** Two stand outside, so the child chooses who goes in. */
  const two = () => play.session.state.out.length > 1;

  const touch = createTouch({
    board,
    session: () => play.session,
    pushOf: (way, side) => (two() ? { way, side, who: play.who } : { way, side }),
    push,
    refused(where, why) {
      guard(() => board.refuse(where, why));
      sound('no');
      ui.refused(why);
    },
    looked: (where) => play.visit.looked(where),
    held: (peek) => ui.held(peek),
    choose(who) {
      // With one outside a tap only makes them wave.
      guard(() => board.choose(who));
      if (!two() || play.session.level.queue) return;
      play.who = who;
      sound('choose');
      ui.chosen(who);
    },
    // Through the play screen, so that the coach knows and Pip says what he shows.
    pip: () => ui.askPip?.(),
    creak: () => sound('lean'),
  });

  const ui = createUi(root, {
    onUndo: undo,
    onRestart: again,
    onHelp: help,
    onHand: (at) => guard(() => board.hand(at)),
    skip: ending.skip,
    showPart,
    onNext: () => start(nextLevel(solved(), levels.length)),
    onOther: () => start(elsewhere() ?? nextLevel(solved(), levels.length)),
    canOther: () => elsewhere() !== null,
    onAgain: () => start(level.id),
    onHome: () => onHome(),
    onMap: () => onMap(),
    onMoreTime,
    known,
    onKnown,
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    readingSilenced: () => reader.silenced(),
    leftHanded,
    locate: (what) => board.screenOf(what),
    onPipSay(text, mood) {
      guard(() => audio.pipSay(text, mood));
      guard(() => board.pipMood(mood));
    },
  });

  const pointAtPip = () => ui.pipAt(board.screenOf({ pip: true }));

  function sync() {
    if (!play) return;
    const { session } = play;
    ui.sync({ canUndo: session.canUndo, right: session.right.length, homes: session.hill.homes.length });
  }

  /** Put everything that moves where it belongs, and say what the push brought. */
  function settle() {
    if (!turning && !stepping) return;
    guard(() => board.finish());
    stepping = false;
    if (turning) landed(turning);
  }

  /** The picture of a push has come to rest. */
  function landed(mine) {
    if (turning !== mine) return;
    turning = null;
    ui.turned(mine.turn, mine.seenBefore);
    if (play.session.solved) finish();
  }

  /** @param {Push} where */
  function push(where) {
    const { session, visit, seen } = play;
    const turn = session.play(where);
    if (!turn) return;
    touch.reset();
    visit.turned(turn);
    const key = keyOf(session.hill, session.state);
    const mine = { turn, seenBefore: seen.has(key) };
    seen.add(key);
    turning = mine;
    guard(() => board.help(null));
    guard(() => board.hand(null));
    ui.held(null);
    sync();
    waited(() => board.play(turn, sound)).then(() => landed(mine));
  }

  /** A button or a key may act on the level: it is open, unsolved and at rest. */
  function ready() {
    settle();
    return Boolean(play) && !done;
  }

  /** What a step back and Again put away. */
  function quiet() {
    guard(() => board.help(null));
    guard(() => board.hand(null));
    sound('undo');
  }

  /** One push back: whoever came out goes in again at that end. */
  function undo() {
    if (!ready() || !play.session.canUndo) return;
    touch.clear();
    // Null: Again was taken back, which has no story.
    const turn = play.session.undo();
    play.visit.back();
    quiet();
    if (turn) {
      stepping = true;
      const mine = run;
      waited(() => board.back(turn, sound)).then(() => {
        if (mine !== run) return;
        stepping = false;
        pointAtPip();
      });
    } else {
      guard(() => board.show(play.session.state));
      pointAtPip();
    }
    sync();
  }

  /** The level as it was at the start; Step back undoes this too. */
  function again() {
    if (!ready()) return;
    touch.clear();
    if (!play.session.again()) return;
    play.visit.again();
    quiet();
    guard(() => board.show(play.session.state));
    pointAtPip();
    sync();
  }

  function help() {
    if (!ready()) return null;
    const given = play.session.help();
    if (!given) return null;
    if ('step' in given) play.visit.helped(given.step);
    // Help that only points may come by itself: a finger that rests keeps what it shows.
    if ('step' in given && given.step === 3) {
      touch.clear();
      push(given.push);
    } else guard(() => board.help(given));
    return given;
  }

  /** Forget what is on its way: the picture and the finger. */
  function cancel() {
    run += 1;
    turning = null;
    stepping = false;
    ending.cancel();
    releaseFingers();
    touch.clear();
    guard(() => board.finish());
    guard(() => board.help(null));
    guard(() => board.hand(null));
    reader.stop();
  }

  /** Keep the level that is being left, when there is something to go on with. */
  function keep() {
    if (!play || !level) return;
    if (!done && (play.session.turns > 0 || play.session.helped > 0)) left.set(level.id, play);
    else left.delete(level.id);
  }

  /** What Next will open once this level is solved. */
  const comingUp = () => nextLevel([...solved(), level.id], levels.length);

  /** Another unsolved level that is open, never the one on the screen: the next one up first. */
  function elsewhere() {
    const open = levels.map(({ id }) => id)
      .filter((id) => id !== level.id && !solved().includes(id) && isOpen(id, solved()));
    return open.find((id) => id > level.id) ?? open[0] ?? null;
  }

  /** What the map can open: the first level of every part that is open. */
  const onTheMap = () => PARTS.map((_, part) => levelAt(part + 1, 1)).filter((id) => isOpen(id, solved()));

  function fit() {
    guard(() => board.setInsets(widest(insets(), ui.covers())));
    pointAtPip();
  }

  function start(levelId) {
    // A push that wins is never lost.
    settle();
    cancel();
    keep();
    const before = level?.place;
    level = levels.find((candidate) => candidate.id === levelId) ?? levels[0];
    const kept = left.get(level.id);
    const isNew = !solved().includes(level.id);
    play = kept ?? fresh(level, !isNew);
    done = false;
    guard(() => board.setInsets(insets()));
    board.load(level, play.session.state, placeFor(level.place));
    if (two()) guard(() => board.choose(play.who));
    guard(() => audio.scene(level.place));
    ui.start(level, Boolean(kept), isNew);
    pointAtPip();
    sync();
    enter(before !== level.place);
  }

  /** @param {Level} next @param {boolean} replay */
  function fresh(next, replay) {
    const session = createSession(next);
    const seen = new Set([keyOf(session.hill, session.state)]);
    return { session, visit: createVisit(next, { replay }), seen, who: /** @type {0|1} */ (0) };
  }

  /** The level comes in. @param {boolean} newPlace */
  async function enter(newPlace) {
    const mine = run;
    ui.hold(true);
    await waited(() => board.arrive(newPlace));
    if (mine !== run) return;
    ui.hold(false);
    guard(() => ahead.ready(level, comingUp()));
  }

  function finish() {
    done = true;
    left.delete(level.id);
    ending.finish(level.id, play.visit.moments(), () => {
      fit();
      guard(() => ahead.ready(level, comingUp()));
    });
  }

  return {
    start,
    /** For the warm-up behind the start screen: whatever the map can open, after `here`.
     * @param {import('../contracts.js').PlaceName} here */
    mapAhead: (here) => ahead.places(here, onTheMap()),
    /** A finger on the board. A tap on a push that still moves counts all the same. */
    down(x, y) {
      if (ending.skip() || !ready()) return;
      guard(() => board.hand(null));
      touch.down(x, y);
    },
    move(x, y) {
      if (play && !done) touch.move(x, y);
    },
    up(x, y) {
      if (play && !done) touch.up(x, y);
    },
    cancelFinger() {
      if (play && !done) touch.cancel();
    },
    undo,
    close() {
      settle();
      cancel();
      keep();
      // The map may lie behind this: a child can pick another place there.
      if (level) guard(() => ahead.map(level.place, onTheMap()));
      play = null;
      level = null;
      ui.close();
    },
    /** Progress was reset or restored: no level goes on where it was. */
    forget() {
      left.clear();
      play = null;
    },
    /** Where the keyboard can walk: every way in, and with two outside each of them. */
    stops() {
      if (!play || done) return [];
      const ways = play.session.hill.ways.flatMap((way, index) => /** @type {const} */ ([0, 1])
        .filter((side) => way.open[side])
        .map((side) => board.screenOf({ way: index, side })));
      return two() ? [...ways, board.screenOf({ who: 0 }), board.screenOf({ who: 1 })] : ways;
    },
    /** Today's time is used up while a level is open: it is finished all the same. */
    timeUp() {
      if (play && !done) ui.pipSaysAfter('play.lastOne', 'tired');
    },
    update(dt) {
      // The search for help goes on a little every frame.
      if (play && !done) {
        play.session.look(LOOK_MS);
        touch.update(dt);
      }
      ui.update(dt);
    },
    /** A level is open and not yet solved: the time that counts as play. */
    get running() { return Boolean(play) && !done; },
    /** Something still moves. */
    get busy() { return Boolean(turning) || stepping; },
    get levelId() { return level?.id ?? null; },
    relayout() {
      if (level) fit();
    },
  };
}
