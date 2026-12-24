/** The rules that every line of Pip keeps (docs/onboarding.md section 6). */
import assert from 'node:assert/strict';

/** @param {{ name: string, messages: Record<string, Record<string, string>> }} idea */
export function lines(idea) {
  const { nl, en } = idea.messages;
  assert.deepEqual(Object.keys(nl).sort(), Object.keys(en).sort(), idea.name);
  for (const [locale, messages] of Object.entries(idea.messages)) {
    for (const [key, text] of Object.entries(messages)) {
      const words = text.split(/\s+/).filter((word) => /\p{L}/u.test(word)).length;
      assert.ok(words <= 12, `${idea.name} ${locale} ${key}: ${words} words`);
      assert.doesNotMatch(text, /\b(fout|wrong|mis|bijna|almost)\b/i, `${idea.name} ${locale} ${key}`);
    }
  }
}
