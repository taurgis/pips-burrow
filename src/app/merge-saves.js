/**
 * @file Two tabs, one save. What another tab stored is taken over whole; only
 * what this tab changed and has not stored yet is laid on top of it.
 */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NOTHING = Object.freeze({ seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 });

/** Today's counters: what both tabs counted adds up. */
function mergeToday(base, ours, theirs) {
  // Days are YYYY-MM-DD, so a later day sorts later.
  if (ours.day !== theirs.day) return ours.day > theirs.day ? ours : theirs;
  const from = base.day === ours.day ? base : NOTHING;
  const sum = (name) => theirs[name] + Math.max(0, ours[name] - from[name]);
  return {
    day: ours.day,
    seconds: sum('seconds'),
    bonus: sum('bonus'),
    levels: sum('levels'),
    // It goes back to 0 when a break reminder is given.
    sinceBreak: ours.sinceBreak < from.sinceBreak ? ours.sinceBreak : sum('sinceBreak'),
  };
}

/** What this tab added to a list since `base`, and `theirs` does not hold yet. */
const added = (base, ours, theirs) => ours.filter((item) => !base.includes(item) && !theirs.includes(item));

/** How often each idea went well: of the ideas this tab counted since `base`, its number stands. */
function mergeHelp(base, ours, theirs) {
  const counted = Object.entries(ours).filter(([idea, times]) => times !== base[idea]);
  return { ...theirs, ...Object.fromEntries(counted) };
}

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

/**
 * A level or a clever moment counts as added here only when `base` did not have
 * it, so that starting again in the other tab is not undone.
 *
 * @param {Object} base the save as this tab last read or wrote it
 * @param {Object} ours the save in this tab
 * @param {Object} theirs the save that another tab stored since
 * @returns {Object} the save to go on with
 */
export function mergeSaves(base, ours, theirs) {
  const merged = { ...theirs };
  for (const [field, value] of Object.entries(ours)) {
    if (!same(value, base[field])) merged[field] = value;
  }
  merged.solved = [...theirs.solved, ...added(base.solved, ours.solved, theirs.solved)].sort((a, b) => a - b);
  merged.feats = [...theirs.feats, ...added(base.feats, ours.feats, theirs.feats)];
  merged.help = mergeHelp(base.help, ours.help, theirs.help);
  merged.hills = mergeHills(base.hills, ours.hills, theirs.hills);
  if (!same(ours.playToday, base.playToday)) merged.playToday = mergeToday(base.playToday, ours.playToday, theirs.playToday);
  return merged;
}
