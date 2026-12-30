/** @file What the grown-ups corner says about the playing: the engine's summary of a journey, with this game's places and words. */

import { journeyProgress } from 'pips-engine/ui/settings/progress-journey.js';
import { registerMessages, t } from '../i18n/index.js';
import { LEVELS_PER_PART, nextLevel, PARTS, placeOf } from '../shared/campaign.js';
import { didLine } from '../ui/base/hill-words.js';
import messages from './progress-messages.js';

registerMessages('progress', messages);

/** @param {import('../platform/store.js').Save} save @returns {import('pips-engine/ui/settings/corner-progress.js').Progress} */
export function progressOf({ solved, feats }) {
  const all = PARTS.length * LEVELS_PER_PART;
  // With everything solved there is no place where the child is now.
  const next = solved.length < all ? nextLevel(solved, all) : null;
  const places = [...new Set(PARTS)].map((place) => ({
    name: t(`home.place.${place}`),
    done: solved.filter((id) => placeOf(id) === place).length,
    of: PARTS.filter((other) => other === place).length * LEVELS_PER_PART,
    here: next !== null && placeOf(next) === place,
  }));
  return journeyProgress({ places, clever: feats.map(didLine), about: t('progress.about'), ask: t('progress.ask') });
}
