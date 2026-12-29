/**
 * @file Wiring only: build every module and connect the screens.
 */

import './polyfills.js';
import './ui/base/index.css';
import 'pips-engine/feel/passage.css';
import 'pips-engine/feel/touch.css';
import { createPassage } from 'pips-engine/feel/passage.js';
import { createTouchMarks } from 'pips-engine/feel/touch.js';
import { createAudio } from './audio/index.js';
import { createReader } from 'pips-engine/audio/read-aloud.js';
import { getLocale } from './i18n/index.js';
import { LEVELS } from './levels/index.js';
import { placeFor } from './render/places/index.js';
import { createBackNavigation } from 'pips-engine/platform/back-navigation.js';
import { createInstall } from 'pips-engine/platform/shell.js';
import { registerPwa } from './platform/pwa.js';
import { createStage } from './render/stage/StageView.js';
import { onSystemContrast } from 'pips-engine/ui/base/contrast.js';
import { isCalm, onSystemCalm } from './ui/base/calm.js';
import { isDialogOpen } from './ui/base/dialog.js';
import { watchTurn } from './ui/base/turn.js';
import { guardGhostTaps } from './ui/base/ghost-taps.js';
import { countSlidTaps } from './ui/base/slid-taps.js';
import { guardZoom } from 'pips-engine/ui/base/zoom.js';
import { watchButtons } from './app/button-sound.js';
import { guard } from 'pips-engine/app/guard.js';
import { createLevelStage } from './app/level-stage.js';
import { createLoop } from 'pips-engine/app/loop.js';
import { onNewSize } from 'pips-engine/app/on-new-size.js';
import { createMake } from './app/make.js';
import { createMenus } from './app/menus.js';
import { createPlayTime } from 'pips-engine/app/play-time.js';
import { watchContext } from './app/recovery.js';
import { showStartupError } from './app/startup-error.js';
import { createState } from './app/state.js';
import { attachTestHook } from 'pips-engine/app/test-hook.js';

/** The warm-up waits for the figures of the start screen, but not longer than this. */
const SETTLE_MS = 6000;
/** The wave between two levels: earth, and grass before it. */
const WAVE = /** @type {const} */ (['#7a5230', '#8cc152']);

function boot() {
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'));
  const root = document.getElementById('ui-root');
  // First: the browser offers to install early, and only once.
  const install = createInstall();
  guardZoom();
  guardGhostTaps();
  countSlidTaps();
  let pwa = null;
  let playing = false;
  let leaveLevel = () => {};
  let state = null;

  const audio = createAudio();
  const reader = createReader({
    getLocale,
    isEnabled: () => state.save.readAloud,
    isMuted: () => state.save.muted,
  });
  const parts = { audio, board: null };
  const back = createBackNavigation();
  const playTime = createPlayTime(() => state);
  // From one level to the next behind a wave, and an answer to every touch.
  const passage = createPassage({ colours: WAVE, calm: isCalm });
  const marks = createTouchMarks({ sound: () => audio.sfx('tick'), calm: isCalm });
  const pass = (swap) => passage.go(swap);

  const level = createLevelStage({
    canvas, levels: LEVELS, parts,
    state: () => state,
    game: {
      root, audio, reader, marks, pass,
      restNow: () => playTime.done(),
      onMoreTime: (granted) => menus.moreTime(granted),
      onHome: () => leaveGame(),
      onMap: () => leaveGame('map'),
      onHill: () => leaveGame('hill'),
      onMine() {
        leaveGame();
        menus.mine();
      },
      showPart: (parent, part, everyone) => menus.showPart(parent, part, everyone),
    },
  });

  const loop = createLoop({
    motion: () => level.stage?.board ?? {},
    beat: () => level.engine?.beat ?? 0,
    board(dt, lively) {
      if (!playing) return;
      // A frame that fails is left out; the rules, the buttons and the coach go on.
      guard(() => level.stage.board.update(dt));
      guard(() => level.engine.render(lively));
    },
    always(dt) {
      level.stage?.game.update(dt);
      level.stage?.buttons.update(dt);
      make.update(dt);
      // Making a hill is play too; only a level is brought to its end when the time is up.
      const running = make.running || level.stage?.game.running;
      if (playing && running && playTime.add(dt) && !make.running) level.stage.game.timeUp();
    },
    onHidden: () => audio.suspend(),
    onVisible: () => audio.resume(),
  });

  const menus = createMenus({
    root, back, reader, install, levels: LEVELS, createStage, pass,
    onSettled: () => level.warm(),
    onForget: () => level.stage?.game.forget(),
    state: () => state,
    playing: () => playing,
    prepare: (levelId) => level.ready(levelId),
    onPlay(levelId) {
      const ready = level.open();
      if (!ready) return;
      playing = true;
      loop.cover('home', false);
      ready.input.setEnabled(true);
      leaveLevel = back.push('level', () => leaveGame());
      ready.game.start(levelId);
    },
    onUpdate: () => pwa?.applyUpdate(),
    sfx: (name, detail) => audio.sfx(name, detail),
    onMine: () => make.open(),
  });
  // Hills of one's own are made on the same board.
  const make = createMake({
    root, back, stage: level, audio, levels: LEVELS, placeFor,
    state: () => state,
    onTired: (again) => menus.tired(again),
    onBoard() {
      playing = true;
      loop.cover('home', false);
    },
    onPaper() {
      playing = false;
      loop.cover('home', true);
    },
    onClose() {
      playTime.store();
      showHome('map');
    },
  });
  // Kept while the sound wakes: the tap that asks for it is often the one that wakes it.
  watchButtons(document, () => audio.sfx('button', { keep: true }));

  /** @param {'start'|'map'|'hill'} [name] */
  function showHome(name) {
    passage.drop();
    playing = false;
    level.stage?.input.setEnabled(false);
    loop.cover('home', true);
    audio.scene('menu');
    menus.showHome(name);
  }

  /** From a level to the start screen or the map, by a button or the device's back. */
  function leaveGame(to) {
    leaveLevel();
    playTime.store();
    level.stage.game.close();
    showHome(to);
  }

  state = createState(parts, { onApplied: menus.applied, onCrash: menus.crashed });
  watchContext(canvas, {
    onLost: () => loop.cover('lost', true),
    // Three.js uploads models and materials again by itself.
    onRestored: () => {
      loop.cover('lost', false);
      level.stage?.board.stir();
    },
  });
  onNewSize(canvas, () => {
    level.engine?.resize();
    level.stage?.game.relayout();
    make.relayout();
  });
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  onSystemCalm(() => state.apply());
  onSystemContrast(() => state.apply());

  state.apply();
  showHome();
  loop.start();
  // On a phone on its side the game waits, after the language of the save is set.
  watchTurn({ hold: loop.hold, reader });
  // It fades away, except with calm motion (index.html, ui/base/base.css).
  document.getElementById('loading')?.classList.add('is-done');
  // Should the start screen never say that it is done, the level is prepared all the same.
  window.setTimeout(level.warm, SETTLE_MS);
  attachTestHook({
    screenOf: (what) => level.stage.board.screenOf(what),
    busy: () => Boolean(level.stage?.game.busy) || passage.busy,
    level: () => level.stage?.game.levelId ?? null,
    drawn: () => ({ ...level.openEngine().renderer.info.render, quality: level.openEngine().preset }),
  });

  // A reload would lose the level, or what a grown-up is typing in a dialog.
  registerPwa({ canApply: () => !playing && !isDialogOpen(), onUpdateReady: menus.updateReady })
    .then((registered) => {
      pwa = registered;
    })
    .catch((error) => console.warn('No offline support this time', error));
}

// The engine's unsupported.js, which the build puts in front of the game, sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) {
  try {
    boot();
  } catch (error) {
    showStartupError(error);
  }
}
