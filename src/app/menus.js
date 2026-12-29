/**
 * @file The screens around a level: the start screen, the settings and the cards
 * over them.
 */

import { levelLimits } from 'pips-engine/platform/play-limits.js';
import { crashReportsAvailable } from '../platform/crash-reports.js';
import { exportSave, importSave, resetProgress, storageWorks } from '../platform/store.js';
import { partOf, LEVELS_PER_PART } from '../shared/campaign.js';
import { guestOfPart, GUESTS } from '../shared/guests.js';
import { limitReached } from '../shared/play-time.js';
import { openLayer } from '../ui/base/layer.js';
import { createHome } from '../ui/home/index.js';
import { createPrompts } from '../ui/prompts/index.js';
import { createSettings } from '../ui/settings/index.js';

/** Who lives in Pip's hill: the guests of the parts that are finished. @param {number[]} solved */
function guestsFor(solved) {
  const inPart = (part) => solved.filter((id) => partOf(id) === part).length === LEVELS_PER_PART;
  return GUESTS.filter((guest) => inPart(guest.part)).map((guest) => guest.name);
}

/** The screens as they are; a test passes its own, so that it needs no page. */
const SCREENS = { createHome, createPrompts, createSettings };

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {{ push(kind: string, onBack: () => void): () => void }} deps.back
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {ReturnType<typeof import('pips-engine/platform/shell.js').createInstall>} deps.install
 * @param {readonly import('../contracts.js').Level[]} deps.levels
 * @param {() => ReturnType<typeof import('./state.js').createState>} deps.state
 * @param {(levelId: number) => void} deps.onPlay
 * @param {() => void} [deps.onMine] to the child's own hills
 * @param {(levelId: number) => Promise<void>|null} [deps.prepare] makes a level
 *   ready while the screen that asked for it is still there; null: nothing to wait for
 * @param {() => boolean} deps.playing a level is on the screen
 * @param {() => void} deps.onUpdate
 * @param {() => void} deps.onSettled the start screen is all there: heavy work may begin
 * @param {() => void} deps.onForget progress was reset or restored
 * @param {import('../contracts.js').Audio['sfx']} deps.sfx
 * @param {(canvas: HTMLCanvasElement) => import('../contracts.js').StageView} deps.createStage
 * @param {typeof SCREENS} [deps.screens]
 * @param {(swap: () => void) => unknown} [deps.pass] goes over to the level with no hard cut; false: it
 *   did not, as one is on its way
 */
export function createMenus({
  root, back, reader, install, levels, state, onPlay, prepare = () => null, playing, onUpdate, onSettled, onForget, sfx, createStage,
  screens = SCREENS, onMine, pass = (swap) => swap(),
}) {
  let updateReady = false;
  /** A crash that no grown-up has been asked about yet. */
  let crashed = false;
  let leaveSettings = () => {};
  /** Counts what was asked for: a level that is still being made ready opens only if nothing came after it. */
  let asked = 0;
  let opening = false;
  /** Built into the game by tools/privacy/: the page about what is kept and sent. */
  const privacyPage = () => './privacy.html';

  /** A level that is on its way is let go. */
  function stay() {
    asked += 1;
    opening = false;
  }

  /** Another screen, or the device's back button, over a level that is on its way. */
  function layer(name, onBack) {
    stay();
    return back.push(name, () => {
      stay();
      onBack();
    });
  }

  const prompts = screens.createPrompts({
    onLayer: back.push,
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    privacyPage,
  });

  /** A choice in the settings. Switching the sound on is answered at once. */
  function choose(patch) {
    const wasMuted = state().save.muted;
    state().change(patch);
    if (wasMuted && patch.muted === false) sfx('button', { keep: true });
  }

  /** More play time today, stored at once. */
  function giveExtraTime() {
    state().keep({ playToday: levelLimits.more(state().save) });
    state().store();
  }

  /** The sum, and then more time. @param {() => void} granted runs after the right answer only */
  function moreTime(granted) {
    prompts.askGrownUp(() => {
      giveExtraTime();
      granted();
    });
  }

  /**
   * @param {'settings'|'grownups'|'language'} name the grown-ups' corner asks the sum first
   * @param {{ part?: string }} [options] which part of the corner
   */
  function openSettings(name, options) {
    openLayer(layer, 'settings', (leave) => {
      leaveSettings = leave;
      settings.open(name, options);
      return settings;
    });
  }

  function askAboutCrash() {
    const { crashReports, crashPromptDismissed } = state().save;
    // Never over an open level: the question waits for the start screen.
    if (!crashed || playing() || crashReports || crashPromptDismissed) return;
    crashed = false;
    prompts.crash({
      // The switch is in the corner, beside what is sent; it stays off until a grown-up turns it on.
      onGrownups: () => openSettings('grownups', { part: 'about' }),
      onNo: () => state().change({ crashPromptDismissed: true }),
    });
  }

  /** Today's time is used up: say so, and a grown-up can add some right there.
   *  @param {() => void} again what was asked for */
  function tired(again) {
    prompts.tired({ onMoreTime: () => moreTime(() => prompts.added({ onPlay: again })) });
  }

  /** The child's own hills, from the map or from the card at the end of the journey. */
  function mine() {
    if (limitReached(state().save)) {
      tired(mine);
      return;
    }
    stay();
    home.close();
    onMine();
  }

  function play(levelId) {
    // A second tap on the way changes nothing.
    if (opening) return;
    if (limitReached(state().save)) {
      tired(() => play(levelId));
      return;
    }
    const open = () => {
      const turn = ++asked;
      opening = true;
      const went = pass(() => {
        if (turn !== asked) return;
        opening = false;
        home.close();
        onPlay(levelId);
      });
      if (went === false) opening = false;
    };
    const wait = prepare(levelId);
    if (!wait) {
      open();
      return;
    }
    opening = true;
    const turn = ++asked;
    wait.then(() => {
      if (turn === asked) open();
    });
  }

  /** The start screen's figures wait while a level is being made. Some of their
   *  steps are long, and one on top of the level's own held the picture up. The
   *  screen keeps the picture it has.
   *  @param {HTMLCanvasElement} canvas */
  function stageView(canvas) {
    const view = createStage(canvas);
    if (!view) return view;
    const update = view.update.bind(view);
    view.update = (dt) => {
      if (!opening) update(dt);
    };
    return view;
  }

  const home = screens.createHome(root, {
    getState() {
      const { solved, feats, newest, muted, soundChosen, quality } = state().save;
      return {
        quality,
        solved,
        feats,
        newest,
        muted,
        soundChosen,
        updateReady,
        levels: levels.map(({ id, place, dots }) => ({ id, place, dots })),
      };
    },
    onPlay(levelId) {
      // Playing without answering is a no, as in the other games: the question comes once.
      if (!state().save.soundChosen) state().change({ muted: true, soundChosen: true });
      play(levelId);
    },
    ...onMine ? { onMine: mine } : {},
    onSettings: () => openSettings('settings'),
    onLanguage: () => openSettings('language'),
    onSound: (muted) => state().change({ muted, soundChosen: true }),
    onUpdate,
    // Kept while the sound wakes: this tap is often the one that wakes it.
    onSfx: (name) => sfx(name, { keep: true }),
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    onLayer: layer,
    createStage: stageView,
    onSettled,
  });

  const settings = screens.createSettings(root, {
    getSave: () => state().save,
    onChange: choose,
    onReset() {
      onForget();
      state().replace(resetProgress(state().save));
    },
    onExport: exportSave,
    onImport(text) {
      const restored = importSave(text);
      if (restored.status === 'ok') {
        onForget();
        state().replace(restored.save);
      }
      return restored.status;
    },
    storageWorks,
    hasVoice: () => reader.hasVoice(),
    onVoices: (listener) => reader.onVoices(listener),
    onSfx: sfx,
    installWay: () => install.way(),
    offlineReady: () => install.offlineReady(),
    onInstall: () => install.ask(),
    onInstallChange: (listener) => install.onChange(listener),
    onExtraTime: giveExtraTime,
    onLayer: back.push,
    crashAvailable: crashReportsAvailable,
    privacyPage,
    onClose() {
      leaveSettings();
      if (!playing()) home.refresh();
    },
  });

  return {
    moreTime,
    tired,
    mine,
    /** The picture on the card at the end of a part: its guest moves into the hill.
     * At the end of the journey it is the whole hill.
     * @param {HTMLElement} parent on the page @param {number} part @param {boolean} [everyone]
     * @returns {() => void} takes it away */
    showPart(parent, part, everyone = false) {
      const guest = guestOfPart(part);
      if (!guest) return () => {};
      const { solved, feats, quality } = state().save;
      const hill = everyone
        ? { guests: guestsFor(solved), treasures: [...feats] }
        : { guests: [guest.name], treasures: [], arriving: guest.name };
      /** @param {import('../contracts.js').GuestSound} name */
      const heard = (name) => sfx(`guest-${name}`);
      return home.picture(parent, (view) => view.showHill(hill, heard), quality);
    },
    /** @param {'start'|'map'|'hill'} [name] the map and Pip's hill lie over the start screen */
    showHome(name = 'start') {
      home.open('start');
      if (name !== 'start') home.open(name);
      askAboutCrash();
    },
    /** A choice was applied, maybe one that the start screen shows. */
    applied() {
      if (!playing()) home.refresh();
    },
    crashed() {
      crashed = true;
      askAboutCrash();
    },
    updateReady() {
      updateReady = true;
      if (!playing()) home.refresh();
    },
  };
}
