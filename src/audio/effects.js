// Sound effects as *pure plans*: (name, theme, rng, detail) -> list of steps (audio/steps.js).
// Every note comes from the pentatonic scale of the theme that is playing, so effects are always in
// key with the music. Levels are low on purpose: nothing here may startle a child, and nothing
// sounds like a punishment. What each sound is, how loud it has to be and how it takes turns is in
// `sounds/` and, for an idea, in `ideas/`.

import { midiToFrequency } from './music/theory.js';
import { playVoice, playWhoosh, playPop, playGlide, playNoise, soundingLength } from './music/voices.js';
import { keyNote } from './steps.js';
import { BOARD_SOUNDS } from './sounds/board.js';
import { GAME_SOUNDS } from './sounds/game.js';
import { GUEST_SOUNDS } from './sounds/guests.js';
import { IDEA_SOUNDS } from './ideas/index.js';

/** Every sound there is, by name. */
export const SOUNDS = Object.freeze(Object.assign({}, BOARD_SOUNDS, ...IDEA_SOUNDS, GAME_SOUNDS, GUEST_SOUNDS));

/** @type {ReadonlyArray<import('../contracts.js').SoundName>} */
export const SOUND_NAMES = Object.freeze(/** @type {import('../contracts.js').SoundName[]} */ (Object.keys(SOUNDS)));

/** The spec of a name, or null for a name without a sound. */
export const soundOf = (name) => (Object.prototype.hasOwnProperty.call(SOUNDS, name) ? SOUNDS[name] : null);

const atLevel = (step, factor) => (step.type === 'note'
  ? { ...step, vel: step.vel * factor }
  : { ...step, peak: step.peak * factor });

/** The plan for one effect; empty for a name that does not exist. */
export function effectPlan(name, theme, rng, detail = {}) {
  const sound = soundOf(name);
  if (!sound) return [];
  const k = (index, octave) => keyNote(theme, index, octave);
  return sound.plan(k, rng, detail).map((step) => atLevel(step, sound.trim));
}

/** Seconds from the start of a plan until its last step has faded. */
export function planLength(plan) {
  return plan.reduce((longest, step) => {
    const length = step.type === 'note' ? soundingLength(step.voice, step.dur) : step.type === 'pop' ? 0.12 : step.dur;
    return Math.max(longest, step.at + length);
  }, 0);
}

const FLOOR = 0.0001;

/** A struck tone: up in `attack` seconds, then dying away, while its pitch slides `from` -> `to`. */
function playTone(ctx, destination, at, { from, to, dur, peak, wave, attack }) {
  const source = ctx.createOscillator();
  source.type = wave;
  source.frequency.setValueAtTime(from, at);
  if (to !== from) source.frequency.exponentialRampToValueAtTime(to, at + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(FLOOR, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(FLOOR, at + dur);
  source.connect(gain);
  gain.connect(destination);
  source.start(at);
  source.stop(at + dur + 0.03);
}

/**
 * Schedule a plan on `destination`, starting at `at` on the audio clock.
 * `budget` (a VoiceBudget) keeps a flurry of effects from piling up.
 */
export function playEffect(ctx, destination, plan, at, budget = null) {
  for (const step of plan) {
    const start = at + step.at;
    if (step.type === 'noise') playNoise(ctx, destination, start, step.dur, step);
    else if (step.type === 'whoosh') playWhoosh(ctx, destination, start, step.dur, step);
    else if (step.type === 'pop') playPop(ctx, destination, start, step);
    else if (step.type === 'glide') playGlide(ctx, destination, start, step.dur, { ...step, type: step.wave });
    else if (step.type === 'tone') playTone(ctx, destination, start, step);
    else if (!budget || budget.acquire(start, start + soundingLength(step.voice, step.dur), true)) {
      playVoice(ctx, step.voice, destination, step.midi ? midiToFrequency(step.midi) : 0, start, step.dur, step.vel, step);
    }
  }
}
