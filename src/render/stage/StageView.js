/**
 * @file The canvas of the start screen and of Pip's hill. What the start screen
 * shows is in stageScene.js, the hill in home-hill.js. It draws only when the
 * picture changed. On the start screen the canvas is the whole screen, and
 * `resize` says which part of it is Pip's.
 */

import { WebGLRenderer } from 'three';
import { describeDevice, rest } from '../engine/Engine.js';
import { isOld, pixelRatioFor } from '../engine/quality.js';
import { GRADE } from '../engine/tone.js';
import { createHomeHill } from './home-hill.js';
import { createStageScene } from './stageScene.js';

/** @param {HTMLCanvasElement} canvas @returns {import('../../contracts.js').StageView} */
export function createStage(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  // The same colours as the board.
  renderer.toneMapping = GRADE;
  const old = isOld(describeDevice(renderer));
  const start = createStageScene({ old });
  /** @type {import('./home-hill.js').HomeHill|null} made at the first visit */
  let hill = null;
  /** @type {any} the picture that is up */
  let content = start;
  let calm = false;
  let lost = false;
  /** How sharp the picture is: the quality that was chosen, or the middle one for 'auto'. */
  let preset = /** @type {import('../../contracts.js').QualityPreset} */ ('balanced');
  /** Pip's part of a canvas that is the whole screen, or null when it is all his. */
  let room = null;

  function draw() {
    if (!lost) renderer.render(content.scene, content.camera);
  }

  /** Only after the canvas has its place: the size of another screen may still be on it. */
  function resize(next) {
    if (next !== undefined) room = next;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    // Behind the buttons there is little but sky and grass, so it may have a quarter more pixels.
    renderer.setPixelRatio(pixelRatioFor(preset, window.devicePixelRatio, room ? width * 0.8 : width, height, old));
    renderer.setSize(width, height, false);
    content.resize(width, height, room);
    content.update(0);
    draw();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    draw();
  });

  return {
    showPip(place, guests) {
      content = start;
      start.setCalm(calm);
      start.setQuality(preset);
      start.showPip(place, guests);
    },
    showHill(home, sound) {
      if (!createHomeHill) return;
      hill ??= createHomeHill();
      content = hill;
      hill.setCalm(calm);
      hill.setQuality(preset);
      hill.show(home, sound);
    },
    at(x, y) {
      const box = canvas.getBoundingClientRect();
      return content.at(x - box.left, y - box.top);
    },
    act: (key) => content.act(key),
    rest() {
      // Off the page until the child comes back, and resize() asks for the buffers again.
      if (!lost) rest(renderer);
    },
    setQuality(choice) {
      const next = choice === 'auto' ? 'balanced' : choice;
      if (next === preset) return;
      preset = next;
      content.setQuality(preset);
      resize();
    },
    setCalm(next) {
      calm = next;
      content.setCalm(next);
    },
    get lively() { return content.lively; },
    get settled() { return content.settled; },
    update(dt) {
      if (content.update(dt)) draw();
    },
    resize,
    dispose() {
      start.dispose();
      hill?.dispose();
      renderer.dispose();
    },
  };
}
