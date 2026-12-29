/** The start screen and the map. Dutch and English are here, the other languages in the files beside this one. */
import { mergeMessages } from '../../i18n/index.js';
import shared from 'pips-engine/ui/home/messages.js';
import asia from './messages-asia.js';
import middle from './messages-middle.js';
import west from './messages-west.js';

export default mergeMessages(shared, {
  nl: {
    name: 'Pip’s Burrow',
    pageAbout: 'Een 3D-holenpuzzel voor kinderen. Geen reclame, geen tracking, werkt zonder internet.',
    mapTitle: 'Langs de heuvels',
    mine: 'Mijn heuvels',
    place: {
      meadow: 'De bloemenwei', patch: 'De moestuin', roots: 'De boomwortels', stream: 'De beek',
      autumn: 'Het herfstbos', evening: 'De avond', feast: 'Feest op de heuvel',
    },
  },
  en: {
    name: 'Pip’s Burrow',
    pageAbout: 'A 3D burrow puzzle for children. No ads, no tracking, plays offline.',
    mapTitle: 'Past the hills',
    mine: 'My hills',
    place: {
      meadow: 'The flower meadow', patch: 'The vegetable garden', roots: 'The tree roots', stream: 'The stream',
      autumn: 'The autumn wood', evening: 'Evening', feast: 'The party on the hill',
    },
  },
  ...west,
  ...middle,
  ...asia,
});
