/** @file The dialog (pips-engine), with the engine's sign under a card that goes on below. */

import './register.js';
import 'pips-engine/ui/base/more-below.css';
import { dressDialogs } from 'pips-engine/ui/base/dialog.js';
import { watchMore } from 'pips-engine/ui/base/more-below.js';

dressDialogs({ watch: (overlay, card, doc) => watchMore(card, null, doc.defaultView) });

export * from 'pips-engine/ui/base/dialog.js';
