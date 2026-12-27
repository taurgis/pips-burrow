/**
 * @file The game screen: it connects the session (what happens), the board (the
 * picture), the play buttons and the sound. The rules are always ahead of the
 * picture, so a finger is answered at once: what still moves stands still where
 * the state says first (docs/architecture.md section 1). A broken animation or
 * sound never ends a level.
 */

import { keyOf } from '../core/rules.js';
import { nextLevel } from '../shared/campaign.js';
import { readInsets } from '../ui/base/layout.js';
import { createPlayUi } from '../ui/play/index.js';
import { t } from '../i18n/index.js';
import { createChoice } from './choice.js';
import { createEnding } from './ending.js';
import { guard, waited } from './guard.js';
import { createKept, newPlay } from './kept-level.js';
import { createOnward } from './onward.js';
import { stopsOf, widest } from './stops.js';
import { createPlaceAhead } from './place-ahead.js';
import { createTouch } from './touch.js';

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Session} Session */
/** @typedef {import('../contracts.js').Push} Push */

/** Milliseconds a frame for the search for help. */
const LOOK_MS = 4;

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
 * @param {() => void} deps.onSoundOn the child asked for sound in Pip's bubble
 * @param {(idea: string) => number} deps.known
 * @param {(idea: string, times: number) => void} deps.onKnown
 * @param {() => void} deps.onHome
 * @param {() => void} deps.onMap
 * @param {() => void} [deps.releaseFingers]
 * @param {Parameters<typeof createKept>[0]} [deps.halfway] the half-played level in the save
 * @param {import('../contracts.js').PlayCallbacks['showPart']} [deps.showPart] the picture at the end of a part
 * @param {typeof createPlayUi} [deps.createUi] a test passes its own, so that it needs no page
 * @param {typeof readInsets} [deps.insets] likewise
 * @param {() => void} [deps.onMine]
 * @param {() => void} [deps.onHill]
 * @param {Parameters<typeof createPlaceAhead>[0]['run']} [deps.prepareAhead] likewise
 */
export function createGame({
  root, board, audio, reader, levels, placeFor, onSolved, solved, restNow, onMoreTime, leftHanded, onSoundOn,
  known, onKnown, onHome, onMap, showPart, onMine, onHill, releaseFingers = () => {}, createUi = createPlayUi, insets = readInsets,
  prepareAhead, halfway = { get: () => null, set() {} },
}) {
  /** @type {Level|null} */
  let level = null;
  /** A hill of one's own is on the board: how to leave it, and how to see it again.
   *  @type {(import('./own-play.js').OwnPlay) | null} */
  let own = null;
  /** The level on the screen. @type {import('./kept-level.js').Play | null} */
  let play = null;
  /** Levels that were left half way, so that they go on where they were. */
  const kept = createKept(halfway);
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

  /** A push that the rules do not allow, or a tap on who may not go. */
  function refused(where, why) {
    guard(() => board.refuse(where, why));
    sound('no');
    ui.refused(why);
  }

  /** After every change of a level: keep what a reload must not lose. A hill of one's own is not kept. */
  const note = () => { if (play && !own) kept.note(play); };

  /** Who of the two outside goes in next. */
  const changed = (who) => {
    ui.chosen(who);
    note();
  };
  const choice = createChoice({ board, play: () => play, refuse: refused, sound, changed });

  const touch = createTouch({
    board,
    session: () => play.session,
    pushOf: choice.pushOf,
    push,
    refused,
    looked: (where) => play.visit.looked(where),
    held: (peek, byRing) => ui.held(peek, byRing),
    choose: choice.tapped,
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
    onShake: () => own?.onShake(),
    onChange: () => own?.onLeave(),
    onOther: () => start(elsewhere() ?? nextLevel(solved(), levels.length)),
    canOther: () => elsewhere() !== null,
    onAgain: () => (own ? begin(level, own.place, false, own) : start(level.id)),
    onHome: () => (own ? own.onLeave() : onHome()),
    onMine: () => onMine?.(),
    onHill: () => onHill?.(),
    onMap: () => onMap(),
    onMoreTime,
    known,
    // A hill of one's own counts for nothing, also not for what Pip thinks the child knows.
    onKnown: (idea, times) => { if (!own) onKnown(idea, times); },
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    readingSilenced: () => reader.silenced(),
    onSoundOn,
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
    note();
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
    note();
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
    note();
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
    } else {
      choice.helped(given);
      guard(() => board.help(given));
      note();
    }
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
    if (play && !own) kept.leave(play, done);
  }

  const { comingUp, elsewhere, onTheMap } = createOnward({ levels, solved, level: () => level.id });

  function fit() {
    guard(() => board.setInsets(widest(insets(), ui.covers())));
    pointAtPip();
  }

  /** Put a level or a hill of one's own on the board.
   *  @param {Level} next @param {import('../contracts.js').Place} place @param {boolean} newPlace
   *  @param {import('./own-play.js').OwnPlay|null} mine */
  function begin(next, place, newPlace, mine) {
    // A push that wins is never lost.
    settle();
    cancel();
    keep();
    level = next;
    own = mine;
    const isNew = !own && !solved().includes(level.id);
    const opened = own ? { play: newPlay(level, true), resumed: false } : kept.open(level, !isNew);
    play = opened.play;
    done = false;
    guard(() => board.setInsets(insets()));
    board.load(level, play.session.state, place);
    if (choice.two()) guard(() => board.choose(play.who));
    guard(() => audio.scene(level.place));
    ui.start(level, opened.resumed, isNew, ...own ? [{ title: t('play.mine') }] : []);
    pointAtPip();
    sync();
    enter(newPlace);
  }

  function start(levelId) {
    const before = level?.place;
    const next = levels.find((candidate) => candidate.id === levelId) ?? levels[0];
    begin(next, placeFor(next.place), before !== next.place, null);
  }

  /** The level comes in. @param {boolean} newPlace */
  async function enter(newPlace) {
    const mine = run;
    ui.hold(true);
    await waited(() => board.arrive(newPlace));
    if (mine !== run) return;
    ui.hold(false);
    if (!own) guard(() => ahead.ready(level, comingUp()));
  }

  function finish() {
    done = true;
    if (own) {
      ending.own(Boolean(own.tired()), fit);
      return;
    }
    ending.finish(level.id, play.visit.moments(), () => {
      fit();
      guard(() => ahead.ready(level, comingUp()));
    });
  }

  return {
    start,
    /** Play a shaken hill of one's own (docs/design.md section 9).
     *  @param {Level} made @param {import('./own-play.js').OwnPlay} mine */
    playOwn: (made, mine) => begin(made, mine.place, false, mine),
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
    cancelFinger(byRing) {
      if (play && !done) touch.cancel(byRing);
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
      own = null;
      ui.close();
    },
    /** Progress was reset or restored: no level goes on where it was. */
    forget() {
      kept.clear();
      play = null;
    },
    /** The level that can be played now, for the buttons over the board; null when none can. */
    get open() { return !play || done ? null : { session: play.session, who: play.who }; },
    /** Where the keyboard can walk: every way in, and with two outside each of them. */
    stops: () => (!play || done ? [] : stopsOf(board, play.session.hill, choice.two())),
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
