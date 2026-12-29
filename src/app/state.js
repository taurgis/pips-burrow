/**
 * @file The save as it is now, and what solving a level brings. Only this file
 * stores it (`platform/store.js` itself writes a reset and an import). What has
 * to hear about a change, and another tab's save, are pips-engine's.
 */

import { createLevels } from 'pips-engine/app/levels.js';
import { createState as createSaveState } from 'pips-engine/app/state.js';
import { earn } from '../core/feats.js';
import { loadStore, readStored, saveStore, watchStore } from '../platform/store.js';
import { completedPart } from '../shared/campaign.js';
import { connectCrashReports } from './crash.js';
import { mergeSaves } from './merge-saves.js';
import { applyPreferences } from './preferences.js';

/**
 * @param {Parameters<typeof applyPreferences>[2]} parts
 * @param {{ onApplied(save: Object): void, onCrash(): void, onTakenOver?(): void }} hooks
 *   `onCrash` runs once, when the game crashed while reports are off.
 *   `onTakenOver` runs after `onApplied` when another tab's save came in
 */
export function createState(parts, { onApplied, onCrash, onTakenOver }) {
  const state = createSaveState({
    store: { loadStore, readStored, saveStore, watchStore },
    merge: mergeSaves,
    prefer: (save, previous) => applyPreferences(save, previous, parts),
    crash: (getSave) => connectCrashReports(getSave, onCrash),
    onApplied,
    onTakenOver,
  });
  return createLevels(state, { earn, completed: completedPart });
}
