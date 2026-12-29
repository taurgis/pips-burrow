/** The privacy page: one text per language, and only what the build really does. */
import { privacyRules } from 'pips-engine/testing/privacy-rules.js';
import MESSAGES from '../../src/ui/settings/messages.js';
import { privacyPage } from '../../tools/privacy/plugin.mjs';
import { repo } from '../helpers/files.mjs';

privacyRules({ repo, privacyPage, folder: 'pips-burrow', messages: MESSAGES });
