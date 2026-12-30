/**
 * The quick check (`npm run quick`, run by the pre-commit hook): lint, types, dead code and the tests that
 * belong to what changed since origin/main. Of a test file below that takes long it runs a part, unless the
 * file changed. GitHub runs everything.
 */
import { quickCli } from 'pips-engine/check/quick.mjs';

quickCli({
  root: new URL('../', import.meta.url),
  long: [
    'tests/core/session.test.js',
    ['tests/render/figures/gap.test.js', ['tools/clip/']],
    'tests/render/guests/guests.test.js',
    'tests/render/places/board.test.js',
    'tests/render/places/clear.test.js',
    'tests/render/places/places.test.js',
    'tests/render/places/room.test.js',
    'tests/render/places/stream-autumn.test.js',
    'tests/render/scene/board.test.js',
    'tests/render/scene/ends.test.js',
    'tests/render/scene/finger.test.js',
    'tests/render/scene/frame.test.js',
    'tests/render/scene/idea-bend.test.js',
    'tests/render/scene/ideas/queue.test.js',
    'tests/render/scene/mixed.test.js',
    'tests/render/scene/mouse.test.js',
    'tests/render/scene/nests-bed.test.js',
    'tests/render/scene/photos.test.js',
    'tests/render/scene/play.test.js',
    'tests/render/scene/shaft.test.js',
    ['tests/render/travel/clip.test.js', ['tools/clip/']],
    'tests/render/travel/move-in.test.js',
    ['tests/render/travel/own-clip.test.js', ['tools/clip/']],
    'tests/render/travel/paws.test.js',
  ],
});
