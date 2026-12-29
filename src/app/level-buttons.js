/**
 * @file What the buttons of an open level do: Step back, Again and Help. Step back
 * and Again wait for what still moves (answer.js); Help does not.
 */

import { guard } from 'pips-engine/app/guard.js';

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {() => import('./kept-level.js').Play | null} deps.play the level on the screen
 * @param {() => boolean} deps.ready brings the picture to rest; false when the level cannot be acted on
 * @param {() => void} deps.flush does everything that still waits
 * @param {{ waits(): boolean, later(act: () => void): void }} deps.answer
 * @param {{ clear(): void }} deps.touch the finger on the board
 * @param {(help: import('../contracts.js').Help) => void} deps.helped
 * @param {(push: import('../contracts.js').Push) => void} deps.push
 * @param {(turn: import('../contracts.js').Turn) => void} deps.stepBack plays a push the other way round
 * @param {(name: import('../contracts.js').SoundName) => void} deps.sound
 * @param {() => void} deps.note keeps what a reload must not lose
 * @param {() => void} deps.sync the buttons as they are now
 * @param {() => void} deps.pointAtPip
 */
export function createLevelButtons({ board, play, ready, flush, answer, touch, helped, push, stepBack, sound, note, sync, pointAtPip }) {
  const waited = (act) => () => (answer.waits() ? answer.later(act) : act());

  /** What a step back and Again put away. */
  function quiet() {
    guard(() => board.help(null));
    guard(() => board.hand(null));
    sound('undo');
  }

  /** One push back: whoever came out goes in again at that end. */
  function undo() {
    if (!ready() || !play().session.canUndo) return;
    const { session, visit } = play();
    touch.clear();
    // Null: Again was taken back, which has no story.
    const turn = session.undo();
    visit.back();
    note();
    quiet();
    if (turn) stepBack(turn);
    else {
      guard(() => board.show(session.state));
      pointAtPip();
    }
    sync();
  }

  /** The level as it was at the start; Step back undoes this too. */
  function again() {
    if (!ready()) return;
    const { session, visit } = play();
    touch.clear();
    if (!session.again()) return;
    visit.again();
    note();
    quiet();
    guard(() => board.show(session.state));
    pointAtPip();
    sync();
  }

  function help() {
    flush();
    if (!ready()) return null;
    const { session, visit } = play();
    const given = session.help();
    if (!given) return null;
    if ('step' in given) visit.helped(given.step);
    // Help that only points may come by itself: a finger that rests keeps what it shows.
    if ('step' in given && given.step === 3) {
      touch.clear();
      push(given.push);
    } else {
      helped(given);
      guard(() => board.help(given));
      note();
    }
    return given;
  }

  return { undo: waited(undo), again: waited(again), help };
}
