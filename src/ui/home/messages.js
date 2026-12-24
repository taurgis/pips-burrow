/** The start screen and the map. Dutch and English are here, the other languages in the files beside this one. */
import asia from './messages-asia.js';
import middle from './messages-middle.js';
import west from './messages-west.js';

export default {
  nl: {
    name: 'Pip’s Burrow',
    play: 'Spelen',
    level: 'Level {number}',
    map: 'Kaart',
    mapTitle: 'Langs de heuvels',
    mine: 'Mijn heuvels',
    back: 'Terug',
    soundOn: 'Geluid aan',
    askSound: 'Geluid aan?',
    language: 'Taal',
    settings: 'Instellingen',
    update: 'Bijwerken',
    levels: 'Level {from} tot en met {to}',
    levelDone: 'Level {number}, klaar',
    place: {
      meadow: 'De bloemenwei', patch: 'De moestuin', roots: 'De boomwortels', stream: 'De beek',
      autumn: 'Het herfstbos', evening: 'De avond', feast: 'Feest op de heuvel',
    },
  },
  en: {
    name: 'Pip’s Burrow',
    play: 'Play',
    level: 'Level {number}',
    map: 'Map',
    mapTitle: 'Past the hills',
    mine: 'My hills',
    back: 'Back',
    soundOn: 'Sound on',
    askSound: 'Sound on?',
    language: 'Language',
    settings: 'Settings',
    update: 'Update',
    levels: 'Levels {from} to {to}',
    levelDone: 'Level {number}, done',
    place: {
      meadow: 'The flower meadow', patch: 'The vegetable garden', roots: 'The tree roots', stream: 'The stream',
      autumn: 'The autumn wood', evening: 'Evening', feast: 'The party on the hill',
    },
  },
  ...west,
  ...middle,
  ...asia,
};
