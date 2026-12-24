/**
 * @file The sounds that belong to an idea, one file each. A file exports its sounds by name, in the
 * form of `audio/sounds/board.js`, with everything the tests and the meter need. A new idea adds its
 * own two lines here and nothing anywhere else: `import shaft from './shaft.js';` and `shaft,` in
 * the list. Its names leave `STILL_TO_COME` in `tests/audio/effects.test.js`.
 */

import bend from './bend.js';
import photos from './photos.js';
import nests from './nests.js';
import bed from './bed.js';
import shaft from './shaft.js';
import badger from './badger.js';
import mouse from './mouse.js';
import two from './two.js';
import queue from './queue.js';

/** @type {ReadonlyArray<Record<string, object>>} */
export const IDEA_SOUNDS = Object.freeze([shaft, mouse, photos, badger, two, nests, bend, bed, queue]);
