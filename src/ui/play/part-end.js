/**
 * @file What the two lasting rewards look like, instead of the ordinary card
 * (docs/design.md sections 8 and 9), with pips-engine's `ui/play/part-end.js`. A
 * finished part of ten: a calm card on which its guest moves into Pip's hill. The
 * last part to be finished ends the journey: the whole hill is on it. A treasure:
 * the ordinary card with the treasure and what the child did. Null gives the
 * ordinary card (`card.js`).
 */

import './part-end.css';
import { createPartEnd as engineEnd } from 'pips-engine/ui/play/part-end.js';
import { t } from '../../i18n/index.js';
import { guestOfPart } from '../../shared/guests.js';
import { didLine, guestName } from '../base/hill-words.js';
import { treasureArt } from '../base/treasure-art.js';
import { createCard, createEndWays } from './card.js';

/**
 * @param {import('./card.js').Result} result
 * @param {import('./card.js').Words} words
 * @param {import('../../contracts.js').PlayCallbacks} callbacks
 * @returns {import('./card.js').Card | null}
 */
export function createPartEnd(result, words, callbacks) {
  return engineEnd(result, words, callbacks, {
    card: (got, said) => createCard(got, said, callbacks),
    treasure: (feat) => ({ title: t('hill.treasure'), line: didLine(feat), picture: treasureArt(feat) }),
    part: (part, end) => ({
      title: t(end ? 'play.allDone' : 'hill.newHere'),
      line: end ? t('play.everyone') : guestName(guestOfPart(part)?.name ?? 'bumblebee'),
    }),
    ways: () => ({ done: t('play.done'), on: t('play.goOn') }),
    classOf: (end) => (end ? ' play-card--end' : ''),
    ends: createEndWays,
  });
}
