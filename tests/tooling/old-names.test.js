/** Nothing of the game this one was copied from is left in what is shipped. */
import { oldNameRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

// "hat" is a word of German, so the texts are only held to the English plural.
const OLD = /penguin|pingu[iï]n|pinguïn|\bfloes?\b|ijsschots|\bswim|\bcolony\b|\bkolonie\b|starfish|zeester/i;
const HATS = /\bhats\b|hatOf|\.hat\b|'hat'/;

/** The credit is for the code, and the comment in the contract says where types come from. */
oldNameRules({
  repo,
  old: (line) => OLD.test(line) || HATS.test(line),
  credit: /Pip[’']s (Penguins|Starfish)|pips-(penguins|starfish)/,
  found: ['a penguin', 'two floes', 'they swim', 'the colony', 'const hats = []'],
  clean: ['that hat is hers in German: er hat', 'whatever', 'a hill, a tunnel, a shaft'],
});
