/**
 * @file Real, named buttons over the hill (the engine's `ui/board-buttons`), for
 * a switch, a screen reader and Tab. A press goes the same way as the keyboard's
 * ring: through the finger's own handlers. A finger itself never meets them.
 */

import { createBoardButtons } from 'pips-engine/ui/board-buttons/board-buttons.js';
import 'pips-engine/ui/board-buttons/board-buttons.css';
import { t } from '../i18n/index.js';
import { crewOf } from '../shared/hill.js';
import { animalName, boardStops } from '../ui/play/board-names.js';
import { guard } from 'pips-engine/app/guard.js';

/** Seconds between two looks at the hill: often enough to follow a resize or a push. */
const EVERY_S = 0.1;

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {HTMLCanvasElement} deps.canvas
 * @param {Pick<import('../contracts.js').Board, 'screenOf'>} deps.board
 * @param {Pick<ReturnType<typeof import('./game.js').createGame>, 'open'|'busy'|'hurry'>} deps.game
 * @param {Pick<import('../contracts.js').HoldInput, 'tap'|'look'>} deps.input
 */
export function createBoardStops({ root, canvas, board, game, input }) {
  /** @type {import('../ui/play/board-names.js').BoardStop[]} */
  let stops = [];
  /** The last press: the level as it was, to say what it did. */
  let pressed = null;
  let since = EVERY_S;

  function read() {
    const open = game.open;
    if (!open) return [];
    const { session, who } = open;
    return boardStops({
      hill: session.hill, state: session.state, right: session.right, chosen: who, at: (what) => board.screenOf(what),
    });
  }

  /** @param {string} id */
  function press(id) {
    const stop = stops.find((candidate) => candidate.id === id);
    const open = game.open;
    if (!stop || !open) return;
    const { session, who } = open;
    const push = 'way' in stop.what
      ? { ...stop.what, ...session.state.out.length > 1 ? { who } : {} }
      : null;
    pressed = { session, what: stop.what, before: session.state, push, peek: push ? session.peek(push) : null };
    input.tap(stop);
  }

  /** What the last press did, in one sentence. */
  function say() {
    if (!pressed) return '';
    const { session, what, before, push, peek } = pressed;
    pressed = null;
    const crew = crewOf(session.level);
    if (!push) {
      // Somebody outside: a choice between two, or somebody who is still behind the other one.
      if (!('who' in what) || session.state.out.length < 2) return '';
      if (session.level.queue) return what.who ? t('play.queue') : '';
      return game.open?.who === what.who ? t('board.turn', { animal: animalName(crew[session.state.out[what.who]]) }) : '';
    }
    if (!peek.ok) return t(`play.${peek.why}`);
    if (session.state === before) return '';
    const way = session.hill.ways[push.way];
    const out = push.side ? 0 : 1;
    const side = t(`board.${(way.kind === 'tunnel' ? ['left', 'right'] : ['top', 'bottom'])[out]}`);
    const came = t('board.came', { side, animal: animalName(crew[peek.popped]) });
    return session.solved ? [came, t('play.solved')].join(t('board.stop')) : came;
  }

  const buttons = createBoardButtons({
    root,
    surface: canvas,
    label: () => t('board.board'),
    press,
    ring: (stop, fresh) => input.look(stop, fresh),
    busy: () => game.busy,
    hurry: () => game.hurry(),
    say,
  });

  return {
    /** @param {number} dt */
    update(dt) {
      since += dt;
      if (since < EVERY_S) return;
      since = 0;
      // A button that fails never stops the game.
      guard(() => {
        stops = read();
        buttons.update(stops);
      });
    },
  };
}
