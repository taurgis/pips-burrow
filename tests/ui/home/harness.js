/** Just enough of a browser for the start screen and the map (pips-engine's test kit). */
import { homeHarness } from 'pips-engine/testing/home.js';
import { createHome } from '../../../src/ui/home/index.js';
import { placeOf } from '../../../src/shared/campaign.js';

export const { levels, upTo, open } = homeHarness({
  createHome, placeOf,
  // A guest is at x below 100.
  stage: (log) => ({ showHill(home) { log.push(['showHill', home]); }, at: (x) => (x < 100 ? 'marmot' : null), act(key) { log.push(['act', key]); }, setExtraClear() {} }),
  // Only where a test says that the app can make hills.
  callbacks: (now, call) => (now.withMine ? { onMine: call('mine') } : {}),
});
