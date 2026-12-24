/** @file What the game needs to know while a shaken hill of one's own is played. */

/**
 * @typedef {Object} OwnPlay
 * @property {import('../contracts.js').Place} place its place, with a look that stays
 * @property {() => void} onShake shake it once more
 * @property {() => void} onLeave back to the maker
 * @property {() => boolean} tired today's time is used up
 */

export {};
