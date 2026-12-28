/** @file The dialog (pips-engine), with this game's sign under a card that goes on below. */

import './register.js';
import './more-below.css';
import { dressDialogs } from 'pips-engine/ui/base/dialog.js';
import { signMoreBelow } from './more-below.js';

dressDialogs({ watch: signMoreBelow });

export * from 'pips-engine/ui/base/dialog.js';
