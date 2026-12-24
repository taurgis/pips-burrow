/** The words of Pip's hill and the treasures (`hill-words.js`). Dutch and English are here, the other
 *  languages in the files beside this one. */
import asia from './hill-messages-asia.js';
import middle from './hill-messages-middle.js';
import west from './hill-messages-west.js';

export default {
  nl: {
    title: 'Pips heuvel',
    newHere: 'Nieuw in Pips heuvel!',
    treasure: 'Een schat voor de heuvel!',
    guestFor: '{name}: level {from} tot {to}',
    thingFor: '{name}. {did}',
    guest: {
      bumblebee: 'De hommel', kingfisher: 'De ijsvogel', cricket: 'De veldkrekel', waterVole: 'De woelrat',
      sandMartin: 'De oeverzwaluw', hamster: 'De hamster', marmot: 'De marmot', puffin: 'De papegaaiduiker',
      platypus: 'Het vogelbekdier', burrowingOwl: 'De holenuil', prairieDog: 'De prairiehond',
      gopherTortoise: 'De goferschildpad', armadillo: 'Het gordeldier', wombat: 'De wombat',
      fennec: 'De woestijnvos', kiwi: 'De kiwi', aardvark: 'Het aardvarken', beeEater: 'De bijeneter',
      meerkats: 'De stokstaartjes', vixen: 'De vos met haar welpen',
    },
    thing: {
      shortest: 'Een schommel', own: 'Een vlieger', reopen: 'Een bruggetje', double: 'Een windgong',
      look: 'Een verrekijker', crowd: 'Een slinger', straight: 'Een windhaan', onward: 'Een warme lantaarn',
    },
    did: {
      shortest: 'Jij vond de kortste weg!', own: 'Jij deed het op jouw manier!', reopen: 'Jij deed een tunnel weer open!',
      double: 'Twee tunnels in één keer!', look: 'Jij keek eerst goed!', crowd: 'Zo veel dieren, en jij deed het!',
      straight: 'In één keer door!', onward: 'Jij hield vol!',
    },
  },
  en: {
    title: 'Pip’s hill',
    newHere: 'New in Pip’s hill!',
    treasure: 'A treasure for the hill!',
    guestFor: '{name}: level {from} to {to}',
    thingFor: '{name}. {did}',
    guest: {
      bumblebee: 'The bumblebee', kingfisher: 'The kingfisher', cricket: 'The field cricket', waterVole: 'The water vole',
      sandMartin: 'The sand martin', hamster: 'The hamster', marmot: 'The marmot', puffin: 'The puffin',
      platypus: 'The platypus', burrowingOwl: 'The burrowing owl', prairieDog: 'The prairie dog',
      gopherTortoise: 'The gopher tortoise', armadillo: 'The armadillo', wombat: 'The wombat',
      fennec: 'The fennec fox', kiwi: 'The kiwi', aardvark: 'The aardvark', beeEater: 'The bee-eater',
      meerkats: 'The meerkats', vixen: 'The fox and her cubs',
    },
    thing: {
      shortest: 'A swing', own: 'A kite', reopen: 'A little bridge', double: 'A wind chime',
      look: 'A telescope', crowd: 'Bunting', straight: 'A weathercock', onward: 'A warm lantern',
    },
    did: {
      shortest: 'You found the shortest way!', own: 'You did it your own way!', reopen: 'You opened a tunnel again!',
      double: 'Two tunnels in one go!', look: 'You looked first!', crowd: 'So many animals, and you did it!',
      straight: 'Straight through!', onward: 'You kept going!',
    },
  },
  ...west,
  ...middle,
  ...asia,
};
