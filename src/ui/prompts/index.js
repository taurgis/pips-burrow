/**
 * @file The cards over the start screen: today's play time is up, and the question
 * after a crash (pips-engine), with this game's words.
 */

import 'pips-engine/ui/prompts/prompts.css';
import '../base/dialog.js';
import '../base/gate.js';
import { registerMessages } from '../../i18n/index.js';
import { createPrompts } from 'pips-engine/ui/prompts/index.js';
import messages from './messages.js';

registerMessages('prompts', messages);

export { createPrompts };
