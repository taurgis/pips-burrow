/** The play screen on the fake page, with a record of everything it asks the game. */
import { setLocale } from '../../../src/i18n/index.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** What the fake page lacks: sizes, all nothing unless a test sets them. */
function addSizes(node) {
  const proto = Object.getPrototypeOf(node);
  if ('offsetHeight' in proto) return;
  for (const name of ['clientWidth', 'clientHeight', 'offsetHeight', 'offsetWidth', 'offsetLeft', 'offsetTop']) {
    Object.defineProperty(proto, name, { writable: true, configurable: true, value: 0 });
  }
}

/** A level of two tunnels and two pushes, so that twelve pushes are a long search. */
export const level = (id = 7, extra = {}) => ({
  id, place: 'meadow', rows: ['rm', 'mr'], plan: [{ way: 0, side: 0 }, { way: 1, side: 0 }], role: 'easy', dots: 1, ...extra,
});

export const result = (extra = {}) => ({ isNew: true, last: false, rest: null, earned: null, other: null, ...extra });

export const state = (extra = {}) => ({ canUndo: true, right: 0, homes: 2, ...extra });

/** A push that brings nothing, on the level above: what the game would say about it. */
export const turn = /** @type {any} */ ({
  push: { way: 0, side: 0 }, popped: 0, came: 4, closed: [], opened: [], won: false,
  state: { spots: [4, 0, 2, 3], out: [1] },
});

/**
 * @param {{ read?: boolean, silenced?: boolean, leftHanded?: boolean, skip?: () => boolean, coach?: any,
 *   help?: () => any, canOther?: () => boolean,
 *   showPart?: (parent: HTMLElement, part: number, everyone?: boolean) => () => void }} [options]
 */
export function open({
  read = false, silenced = false, leftHanded = false, skip = () => false, coach, help = () => null, canOther, showPart,
} = {}) {
  const browser = installBrowser();
  addSizes(browser.document.body);
  setLocale('en');
  /** Every call to the game, as `[name, ...arguments]`. */
  const calls = [];
  const record = (name) => (...args) => { calls.push([name, ...args]); };
  const callbacks = {
    onUndo: record('undo'), onRestart: record('restart'), onHand: record('hand'),
    onHelp() {
      calls.push(['help']);
      return help();
    },
    onNext: record('next'), onOther: record('other'), onAgain: record('again'),
    onHome: record('home'), onMap: record('map'), onMine: record('mine'), onHill: record('hill'), onMoreTime: record('moreTime'),
    known: () => 0, onKnown: record('known'),
    onReadAloud: record('read'), canReadAloud: () => read, readingSilenced: () => silenced,
    leftHanded: () => leftHanded, locate: () => ({ x: 0, y: 0 }), onPipSay: record('say'), skip, canOther, showPart,
  };
  const ui = createPlayUi(/** @type {any} */ (browser.document.body), callbacks, coach ? { coach } : {});
  const byClass = (name) => browser.byClass(name);
  return {
    browser,
    ui,
    calls,
    callbacks,
    /** @param {string} name the arguments of each call */
    called: (name) => calls.filter(([n]) => n === name).map(([, ...args]) => args),
    find: browser.find,
    byClass,
    /** Whether a button is not of use yet. */
    away: (key) => browser.find(key).classList.contains('play-away'),
    /** The words under a node, in order. */
    words: (node) => [node, ...node.walk()].map((child) => child.textContent).filter(Boolean).join('|'),
  };
}
