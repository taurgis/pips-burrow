/** The play screen: buttons, cards and the few lines it says itself. Dutch and English are here,
 *  the other languages in the files beside this one. Pip's lines at a level belong to the coach
 *  (package ON). */
import shared from 'pips-engine/ui/play/messages.js';
import { mergeMessages } from '../../i18n/index.js';
import asia from './messages-asia.js';
import middle from './messages-middle.js';
import west from './messages-west.js';

export default mergeMessages(shared, {
  nl: {
    level: 'Level {level}',
    restart: 'Opnieuw',
    undo: 'Stap terug',
    help: 'Help',
    offer: 'Ander level',
    solved: 'Iedereen is thuis!',
    again: 'Nog eens',
    map: 'Kaart',
    done: 'Klaar voor nu',
    goOn: 'We gaan verder',
    everyone: 'Iedereen woont nu bij Pip!',
    allDone: 'De hele reis is gedaan!',
    badger: 'Zo pas ik er niet door!',
    closed: 'Hier kan je er niet in.',
    queue: 'Eentje tegelijk!',
    tryBack: 'We zijn ver weg. Eén stap terug?',
    canWait: 'Deze mag ook later.',
    mine: 'Mijn heuvel',
    mineAll: 'Mijn heuvels',
    back: 'Terug',
    shake: 'Schudden',
    change: 'Veranderen',
  },
  en: {
    level: 'Level {level}',
    restart: 'Again',
    help: 'Help',
    offer: 'Another level',
    solved: 'Everybody is home!',
    again: 'Once more',
    map: 'Map',
    done: 'Done for now',
    goOn: 'On we go',
    everyone: 'Everybody lives with Pip now!',
    allDone: 'The whole journey is done!',
    badger: 'I don’t fit through there!',
    closed: 'No way in here.',
    queue: 'One at a time!',
    tryBack: 'We’ve wandered far. One step back?',
    canWait: 'This one can wait.',
    mine: 'My hill',
    mineAll: 'My hills',
    back: 'Back',
    shake: 'Shake',
    change: 'Change',
  },
  ...west,
  ...middle,
  ...asia,
});
