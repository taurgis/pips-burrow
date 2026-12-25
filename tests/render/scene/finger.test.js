/**
 * Which row a finger means: the one whose arrow is nearest to it, also when it
 * comes down a little low, on the floor under that arrow. A finger never has to
 * aim. Checked over every level, on upright and sideways screens of a phone and
 * a tablet, with the room the buttons take.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { createSession } from '../../../src/core/session.js';
import { LEVELS } from '../../../src/levels/index.js';
import { createBoard } from '../../../src/render/scene/BoardScene.js';
import { placeFor } from '../../../src/render/places/index.js';

/** Width, height and what the buttons take (ui/play/play.css). */
const SCREENS = [
  [320, 568, { top: 96, bottom: 96, left: 0, right: 0 }],
  [568, 320, { top: 26, bottom: 4, left: 124, right: 124 }],
  [375, 667, { top: 96, bottom: 96, left: 0, right: 0 }],
  [667, 375, { top: 26, bottom: 4, left: 124, right: 124 }],
  [768, 1024, { top: 92, bottom: 112, left: 0, right: 0 }],
  [1024, 768, { top: 92, bottom: 112, left: 0, right: 0 }],
];

/** How far above and below an arrow a finger still means it, of the way to the next row's arrow. */
const REACH = 0.45;

function engine(width, height) {
  return {
    scene: new Scene(), camera: new PerspectiveCamera(22, width / height, 1, 200), preset: 'balanced', width, height,
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) },
    setBackground() {}, setQuality() {},
  };
}

/** The open arrows of the rows: tunnels and bends, not the shafts, which run across the rows. */
const arrowsOfRows = (hill) => hill.ways.flatMap((way, index) => (way.kind === 'shaft' ? [] : [0, 1]
  .filter((side) => way.open[side]).map((side) => ({ way: index, side }))));

test('a finger a little above or below an arrow still means that row', () => {
  for (const [width, height, insets] of SCREENS) {
    const board = createBoard(/** @type {any} */ (engine(width, height)));
    board.setInsets(insets);
    for (const level of LEVELS) {
      const session = createSession(level);
      if (session.hill.rows.length < 2) continue;
      board.load(level, session.state, placeFor(level.place));
      const arrows = arrowsOfRows(session.hill).map((way) => ({ ...way, at: board.screenOf(way) }));
      // From one row to the next: the smallest step between arrows that are not level with each other.
      const steps = arrows.flatMap((a) => arrows.map((b) => b.at.y - a.at.y)).filter((step) => step > 10);
      const pitch = Math.min(...steps);
      for (const { way, at } of arrows) {
        for (const off of [-REACH, REACH]) {
          const meant = board.at(at.x, at.y + off * pitch);
          assert.equal(meant && 'way' in meant ? meant.way : null, way,
            `${width}x${height} level ${level.id}: ${Math.round(off * pitch)} px from the arrow of way ${way}`);
        }
      }
    }
    board.dispose();
  }
});
