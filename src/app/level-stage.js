/**
 * @file The 3D side of a level: engine, board, game screen and finger. It is made
 * when it is first needed: behind the start screen, in small steps, or at the tap
 * on Play if that comes first.
 */

import { createSession } from '../core/session.js';
import { createHoldInput } from '../input/HoldInput.js';
import { gripAt } from './touch.js';
import { placeFor } from '../render/places/index.js';
import { createEngine } from '../render/engine/Engine.js';
import { createBoard } from '../render/scene/BoardScene.js';
import { nextLevel } from '../shared/campaign.js';
import { createBoardStops } from './board-stops.js';
import { createGame } from './game.js';
import { applyToBoard } from './preferences.js';
import { showStartupError } from './startup-error.js';
import { createWarmUp } from './warm-up.js';

/** Short steps of a level that is being opened share a frame up to this many milliseconds. */
const STEP_BUDGET_MS = 8;

/**
 * @param {Object} deps
 * @param {HTMLCanvasElement} deps.canvas
 * @param {readonly import('../contracts.js').Level[]} deps.levels
 * @param {() => ReturnType<typeof import('./state.js').createState>} deps.state
 * @param {{ audio: import('../contracts.js').Audio, board: import('../contracts.js').Board | null }} deps.parts
 *   what the saved choices are applied to; the board is put in it once it is made
 * @param {Pick<Parameters<typeof createGame>[0], 'root'|'audio'|'reader'|'restNow'|'onMoreTime'|'onHome'|'onMap'|'showPart'|'onMine'|'onHill'|'marks'|'pass'>} deps.game
 */
export function createLevelStage({ canvas, levels, state, parts, game: given }) {
  let engine = null;
  /** @type {{ board: ReturnType<typeof createBoard>, game: ReturnType<typeof createGame>, input: ReturnType<typeof createHoldInput>,
   *  buttons: ReturnType<typeof createBoardStops> } | null} */
  let stage = null;

  const openEngine = () => (engine ??= createEngine(canvas, {}));

  /** The board, and what cannot be without it. */
  function build() {
    if (stage) return stage;
    const board = createBoard(openEngine());
    const game = createGame({
      ...given, board, levels, placeFor,
      onSolved: (levelId, moments) => state().solved(levelId, moments),
      solved: () => state().save.solved,
      leftHanded: () => state().save.leftHanded,
      onSoundOn: () => state().change({ muted: false, soundChosen: true }),
      known: (idea) => state().save.help[idea] ?? 0,
      onKnown: (idea, times) => state().change({ help: { ...state().save.help, [idea]: times } }),
      releaseFingers: () => input.release(),
      halfway: { get: () => state().save.halfway, set: (next) => state().keepHalfway(next) },
    });
    const input = createHoldInput(canvas, {
      onDown: game.down, onMove: game.move, onUp: game.up, onCancel: game.cancelFinger,
      grip: (x, y) => gripAt(board, x, y), stops: game.stops, onBack: game.undo,
    });
    // A level on the screen switches it on.
    input.setEnabled(false);
    applyToBoard(state().save, board);
    parts.board = board;
    stage = { board, game, input, buttons: createBoardStops({ root: given.root, canvas, board, game, input }) };
    return stage;
  }

  /** A browser that cannot draw after all says so, as at a start that fails. */
  function orExplain(open) {
    try {
      return open();
    } catch (error) {
      showStartupError(error);
      return null;
    }
  }

  /** What the board has ready, drawn once: a level and the quality it was made in. */
  let readied = '';
  const keyOf = (level) => `${level.id} ${engine.preset}`;
  const levelOf = (id) => levels.find((candidate) => candidate.id === id) ?? levels[0];

  /**
   * Everything of one level, one small step at a time, drawn once where nobody
   * sees it, so that opening it has nothing left to make. Only while a screen
   * lies over the board.
   * @yields {() => unknown}
   * @param {import('../contracts.js').Level} level
   */
  function* making(level) {
    const place = placeFor(level.place);
    yield* stage.board.prepare(level, place);
    yield* stage.board.rehearse?.(level, createSession(level).state, place) ?? [];
    yield () => { readied = keyOf(level); };
  }

  /** The steps of a level that was asked for, so that a second ask takes their place.
   *  @type {ReturnType<typeof createWarmUp>|null} */
  let asked = null;

  // What Play will open, in small steps behind the start screen.
  const warmUp = createWarmUp(function* steps() {
    yield () => orExplain(openEngine);
    if (!engine) return;
    yield () => orExplain(build);
    if (!stage) return;
    const level = levelOf(nextLevel(state().save.solved, levels.length));
    yield* making(level);
    // The map can open a level of any place the child has reached.
    yield* stage.game.mapAhead(level.place);
  });
  let warming = false;

  return {
    /** Null until it is made. */
    get stage() { return stage; },
    get engine() { return engine; },
    openEngine,
    /**
     * A level was tapped on the start screen or the map: make it ready while that
     * screen is still there.
     * @param {number} levelId
     * @returns {Promise<void>|null} null when there is nothing to wait for
     */
    ready(levelId) {
      warmUp.stop();
      asked?.stop();
      if (stage && readied === keyOf(levelOf(levelId))) return null;
      asked = createWarmUp(function* steps() {
        yield () => orExplain(openEngine);
        if (!engine) return;
        yield () => orExplain(build);
        if (stage) yield* making(levelOf(levelId));
      }, { gap: 0, budget: STEP_BUDGET_MS });
      return asked.start();
    },
    /** @returns the board, the game and the finger, or null when this browser cannot draw */
    open() {
      warmUp.stop();
      asked?.stop();
      // Another level may be on the board after this one.
      readied = '';
      return orExplain(build);
    },
    /** Prepare the first level, once. */
    warm() {
      if (warming) return;
      warming = true;
      warmUp.start();
    },
  };
}
