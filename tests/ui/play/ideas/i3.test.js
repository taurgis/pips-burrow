/** Pip's words for one way, the mouse and the badger, on the examples (docs/onboarding.md section 5). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../../../../docs/reference/rules/levels.mjs';
import { LOCALE_IDS, setLocale, t } from '../../../../src/i18n/index.js';
import { wordCount } from '../words.js';
import '../../../../src/ui/play/index.js';
import { IDEAS } from '../../../../src/ui/play/ideas/index.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { visit } from '../coach-harness.js';

installBrowser();
const level = (id) => EXAMPLES.find((one) => one.id === id);
const idea = (name) => IDEAS.find((one) => one.name === name);
const own = IDEAS.filter((one) => ['ends', 'mouse', 'badger'].includes(one.name));

test('the level that brings an idea opens with its line and ends with its line', () => {
  for (const [id, say, win] of /** @type {const} */ ([
    [51, 'Only one way in here.', 'Round we went!'],
    [61, 'Mouse is friends with everyone.', 'Mouse is happy anywhere.'],
    [81, 'Badger doesn’t fit through the hole.', 'Badger is comfy.'],
  ])) {
    const at = visit(level(id));
    assert.equal(at.words(), say);
    for (const push of at.level.plan) at.push(push);
    const card = at.coach.solved({ isNew: true });
    assert.equal(t(card.line.key), win);
  }
});

test('a finger where the badger would have to come out hears why it cannot', () => {
  const said = idea('badger').held(/** @type {any} */ ({ ok: false, why: 'badger' }), level(81), []);
  assert.deepEqual(said, { key: 'held' });
  assert.equal(idea('badger').held(/** @type {any} */ ({ ok: false, why: 'closed' }), level(81), []), null);
});

test('after a push: coming out at a closed end, a tunnel with the mouse, the badger taken along', () => {
  const ways = [{ way: 0, side: /** @type {0|1} */ (1) }, { way: 1, side: /** @type {0|1} */ (0) }];
  // Of level 51 the upper tunnel is closed at the right, the lower one at the left.
  for (const push of ways) assert.equal(idea('ends').turned(/** @type {any} */ ({ push }), level(51), []), null);
  assert.deepEqual(idea('ends').turned(/** @type {any} */ ({ push: { way: 0, side: 0 } }), level(51), []), { key: 'out' });
  const spots = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const crew = spots.map((id) => ({ animal: id === 0 ? 'mouse' : 'rabbit' }));
  const turn = /** @type {any} */ ({ closed: [0], state: { spots }, before: { spots }, line: [0, 1, 2] });
  assert.deepEqual(idea('mouse').turned(turn, level(61), /** @type {any} */ (crew)), { key: 'fits' });
  assert.equal(idea('mouse').turned({ ...turn, closed: [1] }, level(61), /** @type {any} */ (crew)), null);
  const heavy = /** @type {any} */ (crew.map((f, id) => (id === 0 ? { animal: 'badger' } : f)));
  assert.deepEqual(idea('badger').turned(turn, level(81), heavy), { key: 'along' });
  assert.equal(idea('badger').turned({ ...turn, line: [3, 4] }, level(81), heavy), null);
});

test('the lines are there in every language, short, and never say that a push was not good', () => {
  for (const locale of LOCALE_IDS) {
    for (const one of own) {
      setLocale(locale);
      for (const key of Object.keys(one.messages[locale])) {
        const words = t(`pip-${one.name}.${key}`);
        assert.equal(words.replaceAll('\u00a0', ' '), one.messages[locale][key]); // French: t() keeps ! on the line
        const most = ['say', 'waiting', 'held'].includes(key) ? 12 : 6;
        assert.ok(wordCount(words) <= most, `${locale} ${one.name} ${key}: ${words}`);
        assert.doesNotMatch(words, /\b(fout|mis|bijna|wrong|almost)\b/i);
      }
      assert.deepEqual(Object.keys(one.messages.nl), Object.keys(one.messages.en));
    }
  }
  setLocale('en');
});
