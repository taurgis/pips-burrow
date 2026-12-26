/** What the buttons over the board are called, for switches and screen readers: where a place is, what is
 *  there, and what a press did. Short and without verbs where it can be, so that no language has to
 *  agree with an animal. Dutch and English are here, the other languages in the files beside this one. */
import asia from './board-messages-asia.js';
import middle from './board-messages-middle.js';
import west from './board-messages-west.js';

export default {
  nl: {
    board: 'Heuvel', tunnel: 'Tunnel {n}', ladder: 'Ladder {n}', left: 'links', right: 'rechts', top: 'boven',
    bottom: 'onder', way: '{way}, {side}: {who}', list: ', ', stop: '. ', little: '{animal} (klein)',
    sign: 'Bordje: {animal}', lamp: 'Lampje aan', noWay: 'Geen ingang {side}', outside: 'Buiten: {animal}',
    next: 'Gaat nu naar binnen', choose: 'Druk om eerst te gaan', first: 'Buiten, vooraan: {animal}',
    second: 'Buiten, daarachter: {animal}', help: 'Druk voor hulp', came: 'Eruit, {side}: {animal}',
    turn: 'Nu aan de beurt: {animal}',
    animal: {
      rabbit: 'konijn', mole: 'mol', hedgehog: 'egel', toad: 'pad', otter: 'otter', shelduck: 'bergeend',
      bat: 'vleermuis', squirrel: 'eekhoorn', mouse: 'muis', badger: 'das', pip: 'Pip',
    },
  },
  en: {
    board: 'Hill', tunnel: 'Tunnel {n}', ladder: 'Ladder {n}', left: 'left', right: 'right', top: 'top',
    bottom: 'bottom', way: '{way}, {side}: {who}', list: ', ', stop: '. ', little: 'little {animal}',
    sign: 'Sign: {animal}', lamp: 'Lamp on', noWay: 'No way in: {side}', outside: 'Outside: {animal}',
    next: 'Goes in next', choose: 'Press to go first', first: 'Outside, in front: {animal}',
    second: 'Outside, behind: {animal}', help: 'Press for help', came: 'Out, {side}: {animal}',
    turn: 'Next in: {animal}',
    animal: {
      rabbit: 'rabbit', mole: 'mole', hedgehog: 'hedgehog', toad: 'toad', otter: 'otter', shelduck: 'shelduck',
      bat: 'bat', squirrel: 'squirrel', mouse: 'mouse', badger: 'badger', pip: 'Pip',
    },
  },
  ...west,
  ...middle,
  ...asia,
};
