/**
 * @file Two tabs, one save: the fields that both tabs may add to, and the hills
 * of one's own. Every other field goes to the tab that changed it (pips-engine's
 * `app/merge.js`).
 */

import { createMerge, mergeCounts, mergeList, mergeNumbers, same } from 'pips-engine/app/merge.js';
import { mergeLog } from 'pips-engine/platform/play-log.js';

/**
 * The hills of one's own, place by place: what one tab changed there since `base` stands; when both
 * did, the hill that was changed last, and a hill rather than an emptied place.
 */
function mergeHills(base, ours, theirs) {
  return theirs.map((other, i) => {
    const mine = ours[i];
    if (same(mine, base[i])) return other;
    if (same(other, base[i])) return mine;
    if (!mine || !other) return mine ?? other;
    return mine.changed >= other.changed ? mine : other;
  });
}

export const mergeSaves = createMerge({
  counts: 'levels',
  fields: { solved: mergeNumbers, feats: mergeList, help: mergeCounts, hills: mergeHills, playLog: mergeLog },
});
