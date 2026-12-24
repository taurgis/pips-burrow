/** What the words of every idea hold to (docs/onboarding.md section 2). */
import assert from 'node:assert/strict';

/** How many words a line has. French sets a space before ! and ?, which makes no extra word.
 * @param {string} text */
export const wordCount = (text) => text.split(/\s+/).filter((word) => /\p{L}/u.test(word)).length;

/** @param {import('../../../src/ui/play/ideas/index.js').CoachIdea} idea */
export function lines(idea) {
  assert.deepEqual(Object.keys(idea.messages.nl).sort(), Object.keys(idea.messages.en).sort(), idea.name);
  for (const [language, list] of Object.entries(idea.messages)) {
    for (const [key, text] of Object.entries(list)) {
      assert.ok(wordCount(String(text)) <= 12, `${language} ${idea.name}.${key}: ${text}`);
      assert.doesNotMatch(String(text), /\b(fout|mis|bijna|wrong|almost)\b/i, `${language} ${idea.name}.${key}`);
    }
  }
}
