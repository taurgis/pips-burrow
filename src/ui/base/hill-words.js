/**
 * @file What a guest or a treasure is called, and what it was for: on the card
 * after a level and on Pip's hill (docs/design.md section 8). A treasure's
 * line says what the child did, never what the child is.
 */

import { registerMessages, t } from '../../i18n/index.js';
import { LEVELS_PER_PART, levelAt } from '../../shared/campaign.js';
import { guestOfPart } from '../../shared/guests.js';
import messages from './hill-messages.js';

registerMessages('hill', messages);

/** @param {string} name a guest of shared/guests.js */
export const guestName = (name) => t(`hill.guest.${name}`);

/** A guest and the ten levels that brought it. @param {number} part */
export function guestLine(part) {
  return t('hill.guestFor', {
    name: guestName(guestOfPart(part)?.name ?? 'bumblebee'),
    from: levelAt(part, 1),
    to: levelAt(part, LEVELS_PER_PART),
  });
}

/** What the child did for a treasure. @param {string} feat a name of core/feats.js */
export const didLine = (feat) => t(`hill.did.${feat}`);

/** A treasure and what it was for. @param {string} feat */
export const treasureLine = (feat) => t('hill.thingFor', { name: t(`hill.thing.${feat}`), did: didLine(feat) });
