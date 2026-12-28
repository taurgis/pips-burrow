/**
 * @file Every animal that gets one skin, as it is stacked from shapes, under the
 * name of the file of its skin. The hedgehog's skin comes with the hedgehog,
 * from pips-engine. The badger keeps its stack: at a game's few triangles one
 * skin lost its legs and the black from its face.
 */

import { bat } from './bat.js';
import { hoglet, molePup, rabbitKit } from './little.js';
import { mole } from './mole.js';
import { mouse } from './mouse.js';
import { otter } from './otter.js';
import { rabbit } from './rabbit.js';
import { shelduck } from './shelduck.js';
import { squirrel } from './squirrel.js';
import { toad } from './toad.js';

/** Its feet stay shapes of their own, so that toes and claws stay on them. */
const footed = (kind, apart = /^paw/) => ({ ...kind, apart });

export const SHAPED = Object.freeze({
  rabbit: footed(rabbit), mole: footed(mole), toad: footed(toad), otter: footed(otter),
  bat: footed(bat), squirrel: footed(squirrel), mouse: footed(mouse),
  // Its wings beat on their own: they do not run into its body.
  shelduck: footed(shelduck, /^(wing|paw)/),
  'little-rabbit': footed(rabbitKit), 'little-mole': footed(molePup), 'little-hedgehog': footed(hoglet),
});
