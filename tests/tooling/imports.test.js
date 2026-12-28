/** The import rules of docs/architecture.md section 3. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

/** What each part of src/ may import, besides itself. main.js and app/ may import everything. */
const SHARED = ['core/', 'levels/', 'i18n/', 'shared/', 'contracts.js'];
const RULES = {
  core: ['shared/'],
  levels: ['shared/'],
  i18n: [],
  shared: [],
  render: SHARED,
  audio: SHARED,
  platform: SHARED,
  input: SHARED,
  ui: ['ui/base/', 'i18n/', 'shared/', 'contracts.js'],
};
const PACKAGES = { shared: ['pips-engine/look/pace.js', 'pips-engine/platform/', 'pips-engine/ui/settings/choices.js'], i18n: ['pips-engine/i18n/'], render: ['three', 'pips-engine/look/', 'pips-engine/fox/', 'pips-engine/feel/', 'pips-engine/creatures/', 'pips-engine/world/'], audio: ['pips-engine/audio/'], platform: ['@sentry/', 'virtual:pwa-register'], app: ['three'], ui: ['pips-engine/ui/'] };

const source = (file) => readFileSync(join(root, file), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');

/** Only real imports and re-exports: `'from' in move` is code, not an import. */
const IMPORT = /(?:\b(?:import|export)\b[^'";()=]*?\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"\n]+)['"]/g;
const importsOf = (text) => [...text.matchAll(IMPORT)].map((m) => m[1]);

/** The part a file belongs to; a feature folder in ui/ is a part of its own. */
function partOf(path) {
  const [first, second] = path.split('/');
  if (first === 'ui') return { name: 'ui', own: `ui/${second}/` };
  return { name: first, own: `${first}/` };
}

function breaches(file, specifiers) {
  const path = file.replace(/^src\//, '');
  if (path === 'main.js' || path.startsWith('app/')) return [];
  if (path === 'polyfills.js' || path === 'contracts.js') return specifiers;
  const { name, own } = partOf(path);
  return specifiers.filter((specifier) => {
    if (!specifier.startsWith('.')) return !(PACKAGES[name] ?? []).some((pkg) => specifier.startsWith(pkg));
    const target = posix.join(posix.dirname(path), specifier);
    return !target.startsWith(own) && !(RULES[name] ?? []).some((allowed) => target.startsWith(allowed));
  });
}

test('every file in src/ keeps to the import rules', () => {
  const wrong = filesIn('src', ['.js'])
    .flatMap((file) => breaches(file, importsOf(source(file))).map((specifier) => `${file} imports ${specifier}`));
  assert.deepEqual(wrong, []);
});

test('the check itself notices a breach', () => {
  assert.deepEqual(breaches('src/core/rules.js', ['three', '../i18n/index.js', './solver.js', '../shared/hill.js']), ['three', '../i18n/index.js']);
  assert.deepEqual(breaches('src/ui/play/index.js', ['../home/index.js', '../base/dom.js']), ['../home/index.js']);
  assert.deepEqual(breaches('src/render/scene/BoardScene.js', ['../../audio/index.js', '../toys/a.js', 'three']), ['../../audio/index.js']);
  assert.deepEqual(breaches('src/shared/campaign.js', ['../i18n/index.js', './settings.js']), ['../i18n/index.js']);
  assert.deepEqual(breaches('src/ui/home/progress.js', ['../../shared/campaign.js']), []);
  assert.deepEqual(importsOf("import a from './a.js';\nimport './b.css';\nimport {\n  c,\n} from './c.js';\nexport * from './d.js';\nimport('./e.js');"),
    ['./a.js', './b.css', './c.js', './d.js', './e.js']);
  assert.deepEqual(importsOf("if ('from' in move) rings[move.from].visible = true;"), []);
});

test('core/, levels/, shared/ and render/travel/ use no DOM, no Three.js and no Math.random()', () => {
  const folders = ['src/core', 'src/levels', 'src/shared', 'src/render/travel'];
  const wrong = folders.flatMap((folder) => filesIn(folder, ['.js']))
    .filter((file) => /\b(document|window|navigator|localStorage)\s*[.[]|Math\.random/.test(source(file))
      || importsOf(source(file)).some((specifier) => specifier.startsWith('three')));
  assert.deepEqual(wrong, []);
});

test('only the store touches browser storage, and nobody clears it', () => {
  const files = filesIn('src', ['.js']);
  const touches = files.filter((file) => /localStorage/.test(source(file)));
  assert.deepEqual(touches.filter((file) => file !== 'src/platform/store.js'), []);
  assert.deepEqual(files.filter((file) => /localStorage\??\.clear\s*\(/.test(source(file))), []);
});

test('only app/state.js stores the save', () => {
  const users = filesIn('src', ['.js']).filter((file) => /\bsaveStore\b/.test(source(file)));
  assert.deepEqual(users.filter((file) => !['src/app/state.js', 'src/platform/store.js'].includes(file)), []);
});

/** The features of ui/, each with what its class names start with. */
const CLASSES = { home: 'home', play: 'play', prompts: 'prompt', settings: 'settings' };

/**
 * Links that go around the import rules: one screen reading what another, or
 * ui/base, made. What they need to know, they are told or ask ui/base for.
 */
function links(file, text) {
  const path = file.replace(/^src\//, '');
  const found = [];
  const feature = /^ui\/(\w+)\//.exec(path)?.[1];
  if (feature in CLASSES) {
    for (const [, owner] of text.matchAll(/['"`](home|play|prompts|settings)\.[\w$]/g)) {
      if (owner !== feature) found.push(`a text of ui/${owner}`);
    }
    const own = new RegExp(`^${CLASSES[feature]}(-|$)`);
    for (const [, , selector] of text.matchAll(/\b(?:querySelector(?:All)?|closest|matches)\??\.?\(\s*(['"`])(.*?)\1/g)) {
      for (const [, name] of selector.matchAll(/\.([A-Za-z][\w-]*)/g)) {
        if (!own.test(name)) found.push(`the class .${name}`);
      }
    }
  }
  const pageClasses = ['ui/base/calm.js', 'app/preferences.js'];
  if (!pageClasses.includes(path) && /\b(documentElement|body)\??\.classList/.test(text)) found.push('a class on the page');
  if (path !== 'ui/base/calm.js' && text.includes('prefers-reduced-motion')) found.push('its own reduced-motion query');
  if (/\bMutationObserver\b/.test(text)) found.push('a MutationObserver');
  return found;
}

test('screens do not find each other through the page', () => {
  const wrong = filesIn('src', ['.js'])
    .flatMap((file) => links(file, source(file)).map((link) => `${file} reads ${link}`));
  assert.deepEqual(wrong, []);
});

test('the check itself notices each of those links', () => {
  const home = (text) => links('src/ui/home/index.js', text);
  assert.deepEqual(home("root.querySelector('.prompt-grownups')"), ['the class .prompt-grownups']);
  assert.deepEqual(home("document.querySelector('.modal')"), ['the class .modal']);
  assert.deepEqual(home("document.documentElement.classList.contains('calm')"), ['a class on the page']);
  assert.deepEqual(home('new window.MutationObserver(makeRoom)'), ['a MutationObserver']);
  assert.deepEqual(links('src/app/game.js', "document.documentElement.classList.contains('calm')"), ['a class on the page']);
  assert.deepEqual(links('src/ui/play/index.js', "document.documentElement.classList.contains('left-handed')"), ['a class on the page']);
  assert.deepEqual(links('src/ui/settings/child.js', "window.matchMedia('(prefers-reduced-motion: reduce)')"), ['its own reduced-motion query']);
  assert.deepEqual(links('src/ui/prompts/index.js', "t('settings.grownups')"), ['a text of ui/settings']);
  assert.deepEqual(links('src/ui/prompts/index.js', "t('base.grownups'); t(`prompts.${name}`); node.querySelector('.prompt-icon')"), []);
});
