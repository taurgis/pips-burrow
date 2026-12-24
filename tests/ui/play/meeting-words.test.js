/** The two new things that no idea brings: a higher hill, with the toads at level 41 and the fifth
 *  tunnel at level 121 (docs/onboarding.md section 5). The level asks for them in its `lesson`. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setLocale, t } from '../../../src/i18n/index.js';
import { createWords } from '../../../src/ui/play/coach-words.js';

const LINES = {
  toads: {
    nl: ['Dag padden! De heuvel groeit.', 'Weer een tunnel erbij!'],
    en: ['Hello toads! The hill is growing.', 'One more tunnel!'],
  },
  fifth: {
    nl: ['Zo hoog was hij nog nooit!', 'Tot in de top!'],
    en: ['It’s never been this high!', 'Right to the top!'],
  },
};

test('a level with the toads or a fifth tunnel has Pip’s words at the start and on the card', () => {
  const words = createWords([]);
  for (const [idea, languages] of Object.entries(LINES)) {
    const level = /** @type {any} */ ({ lesson: { idea, say: `${idea}.say`, win: `${idea}.win` } });
    for (const [language, lines] of Object.entries(languages)) {
      setLocale(language);
      assert.deepEqual(['say', 'win'].map((moment) => t(words.lesson(level, /** @type {'say'|'win'} */ (moment)).key)), lines);
    }
  }
});
