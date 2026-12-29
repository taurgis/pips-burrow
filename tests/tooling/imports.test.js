/** The import rules of docs/architecture.md section 3. */
import { importRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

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
const PACKAGES = { shared: ['pips-engine/look/pace.js', 'pips-engine/platform/', 'pips-engine/shared/', 'pips-engine/ui/settings/choices.js'], i18n: ['pips-engine/i18n/'], render: ['three', 'pips-engine/look/', 'pips-engine/fox/', 'pips-engine/feel/', 'pips-engine/creatures/', 'pips-engine/world/'], audio: ['pips-engine/audio/'], platform: ['pips-engine/platform/', '@sentry/', 'virtual:pwa-register'], input: ['pips-engine/input/', 'pips-engine/platform/zoom.js'], app: ['three'], ui: ['pips-engine/ui/'] };

importRules({
  repo,
  table: { rules: RULES, packages: PACKAGES },
  // How the animals travel is worked out without the page or Three.js too.
  pure: ['core', 'levels', 'shared', 'render/travel'],
  pureThree: false,
  examples: [['src/core/rules.js', ['../shared/hill.js'], []]],
});
