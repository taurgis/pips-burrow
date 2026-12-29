/** A phone on its side waits behind a picture; a tablet plays on (pips-engine's test kit). */
import { turnTests } from 'pips-engine/testing/browser/turn.mjs';
import { serveGame } from './game.mjs';

turnTests(serveGame());
