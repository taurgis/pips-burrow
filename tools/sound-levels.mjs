/**
 * How loud the game sounds, measured on its own mix in Chromium: the engine's `buildGraph`,
 * `MusicEngine`, `playEffect` and `playPipPlan` with this game's themes and effects, rendered with an
 * `OfflineAudioContext` at the default volumes.
 *
 * Run: node tools/sound-levels.mjs   (ends with status 1 when a target is missed)
 *
 * - Loudness is K-weighted as in ITU-R BS.1770, in LUFS; 10 lower sounds about
 *   half as loud. The bed is the gated loudness of 24 s of music over 4 seeds,
 *   the punch is the loudest 0.1 s of an effect or a line of Pip.
 * - "Small" is the punch after a steep cut below 500 Hz, a rough stand-in for a
 *   phone speaker. Every effect has to get through it.
 * - Effects are pitched in the key of the place, so each is also measured in
 *   every theme. A sound with `forms` (one home more that is right, a heavier
 *   animal) is measured in each of them.
 * - What an effect has to measure stands with the sound itself (`target` in
 *   `src/audio/sounds/` and `src/audio/ideas/`).
 * - `node tools/sound-levels.mjs --trim` also prints, for each sound that is off,
 *   the `trim` that would bring its forms to the target.
 * - With names (`node tools/sound-levels.mjs pop land`) only those sounds are
 *   measured, without the music and the places: for tuning.
 * - Figures say what is loud. Whether it sounds good, only an ear can tell.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RATE = 48000;
const MUSIC_SECONDS = 24;
const SEEDS = [1, 2, 3, 4];

const BED_RANGE = [-25, -21];
/** The tunes stay as the owner approved them; this one is a shade above the range. */
const BED_EXTRA = { stream: 0.1 };
const TOLERANCE = 1.5;
/** What an effect may lose on a phone's small speaker, in LUFS below its target. */
const SMALL_LOSS = 7;
/** An effect may differ this much in punch from one place to the next. */
const PLACE_SPREAD = 4;
/**
 * Pip's voice is the one of every Pip game. How loud a line is depends on its words, by several LUFS,
 * so these three are fixed: they show when the voice or the mix changes.
 */
const PIP_LINES = [
  { name: 'pip line', text: 'Laat je vinger rusten. Wie komt eruit?', mood: 'talk', target: -27 },
  { name: 'pip cheer', text: 'Allemaal samen thuis!', mood: 'cheer', target: -21.5 },
  { name: 'pip oops', text: 'We zijn ver weg. Eén stap terug?', mood: 'oops', target: -29 },
];

/** Where the shared engine's sources are. */
const ENGINE = join(ROOT, 'node_modules', 'pips-engine', 'src');
/** The page finds `pips-engine/` there, as the build does. */
const PAGE = '<!doctype html><title>meter</title><script type="importmap">{"imports":{"pips-engine/":"/pips-engine/"}}</script>';

/** Serves the sources, so that the page can import the game's own modules. */
async function serve() {
  const server = createServer(async (request, response) => {
    const url = request.url.split('?')[0];
    const path = url.startsWith('/pips-engine/') ? normalize(join(ENGINE, url.slice('/pips-engine/'.length))) : normalize(join(ROOT, url));
    if (url === '/') {
      response.setHeader('content-type', 'text/html');
      return response.end(PAGE);
    }
    try {
      if (![join(ROOT, 'src'), ENGINE].some((folder) => path.startsWith(folder + sep))) throw new Error('outside the sources');
      const body = await readFile(path);
      response.setHeader('content-type', 'text/javascript');
      return response.end(body);
    } catch {
      response.statusCode = 404;
      return response.end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return server;
}

/** Runs in the page: one take on the real graph, as base64 of interleaved floats. */
async function renderTake({ rate, seconds, theme, seed, music, effect, detail, pip }) {
  const [mixer, effects, engine, sequencer, theory, voice] = await Promise.all([
    'mixer', 'effects', 'music/engine', 'music/sequencer', 'music/theory', 'pip-voice',
  ].map((name) => import(`pips-engine/audio/${name}.js`)));
  const [themes, book, game] = await Promise.all(['music/themes', 'effects', 'index'].map((name) => import(`/src/audio/${name}.js`)));
  const { DEFAULT_VOLUMES } = await import('/src/shared/settings.js');
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const graph = mixer.buildGraph(ctx, { sfxRoom: game.SFX_ROOM });
  const gains = mixer.busGains(DEFAULT_VOLUMES);
  const current = themes.THEMES[theme];
  graph.master.gain.value = gains.master;
  graph.music.gain.value = gains.music;
  graph.sfx.gain.value = gains.sfx;
  graph.musicFilter.frequency.value = mixer.MUSIC_CUTOFF_HZ;
  if (music) {
    const band = new engine.MusicEngine(ctx, graph, { themes: themes.THEMES, seed });
    band.setTheme(theme);
    band.prepare(theme); // the built instruments, as after the first seconds of play
    const clock = sequencer.createSequencer(0);
    for (let now = 0; now < seconds; now += 0.05) {
      sequencer.advanceSequencer(clock, now, {
        onStep: (step, time) => { if (time < seconds) band.onStep(step, time); },
        stepSeconds: () => band.stepSeconds(),
      });
    }
  }
  if (effect) {
    const rng = theory.mulberry32(theory.hashSeed(seed, 'sfx'));
    effects.playEffect(ctx, graph.sfx, book.effectPlan(effect, current, rng, detail), 0.1);
  }
  if (pip) voice.playPipPlan(ctx, graph.sfx, voice.planPipLine(pip.text, pip.mood), 0.1);
  const buffer = await ctx.startRendering();
  const samples = new Float32Array(buffer.length * 2);
  for (let channel = 0; channel < 2; channel++) {
    buffer.getChannelData(channel).forEach((value, i) => { samples[i * 2 + channel] = value; });
  }
  const bytes = new Uint8Array(samples.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(binary);
}

/** One biquad over one channel: `[b0, b1, b2, a1, a2]`. */
function filter(input, [b0, b1, b2, a1, a2]) {
  const out = new Float64Array(input.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[i] = y;
  }
  return out;
}

/** The two filters of BS.1770 at 48 kHz. */
const K_WEIGHTING = [
  [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
  [1, -2, 1, -1.99004745483398, 0.99007225036621],
];

/** A fourth-order Butterworth high-pass as two biquads. */
function highpass(frequency) {
  const w = (2 * Math.PI * frequency) / RATE;
  const cos = Math.cos(w);
  return [0.5412, 1.3066].map((q) => {
    const alpha = Math.sin(w) / (2 * q);
    const a0 = 1 + alpha;
    return [(1 + cos) / 2 / a0, -(1 + cos) / a0, (1 + cos) / 2 / a0, (-2 * cos) / a0, (1 - alpha) / a0];
  });
}

const lufs = (power) => -0.691 + 10 * Math.log10(Math.max(power, 1e-12));
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Mean square of both channels together in every window of `seconds`, 10 ms apart. */
function windows(channels, seconds) {
  const length = channels[0].length;
  const sums = new Float64Array(length + 1);
  for (let i = 0; i < length; i++) sums[i + 1] = sums[i] + channels[0][i] ** 2 + channels[1][i] ** 2;
  const size = Math.round(seconds * RATE);
  const hop = RATE / 100;
  const out = [];
  for (let i = 0; i + size <= length; i += hop) out.push((sums[i + size] - sums[i]) / size);
  return out;
}

/** Gated loudness: blocks of 0.4 s every 0.1 s, silence and then quiet blocks left out. */
function integrated(channels) {
  const blocks = windows(channels, 0.4).filter((_, i) => i % 10 === 0).filter((p) => lufs(p) > -70);
  if (!blocks.length) return -Infinity;
  const gate = lufs(mean(blocks)) - 10;
  return lufs(mean(blocks.filter((p) => lufs(p) > gate)));
}

const punch = (channels) => lufs(Math.max(...windows(channels, 0.1)));
const weigh = (channels) => channels.map((channel) => K_WEIGHTING.reduce(filter, channel));
const smallSpeaker = (channels) => weigh(channels.map((channel) => highpass(500).reduce(filter, channel)));

async function main() {
  const server = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);

  async function take(options) {
    const base64 = await page.evaluate(renderTake, { rate: RATE, theme: 'menu', seed: 1, ...options });
    const bytes = Buffer.from(base64, 'base64');
    const samples = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
    return [0, 1].map((channel) => Float64Array.from({ length: samples.length / 2 }, (_, i) => samples[i * 2 + channel]));
  }

  const { THEMES } = await import('../src/audio/music/themes.js');
  const { SOUNDS } = await import('../src/audio/effects.js');
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  let missed = 0;
  const verdict = (ok) => {
    if (!ok) missed += 1;
    return ok ? 'ok' : 'MISSED';
  };
  const row = (...cells) => console.log(cells.map((cell, i) => String(cell).padEnd(i ? 11 : 26)).join(''));

  try {
    row('music', 'bed', 'range');
    for (const theme of only.length ? [] : Object.keys(THEMES)) {
      const levels = [];
      for (const seed of SEEDS) levels.push(integrated(weigh(await take({ seconds: MUSIC_SECONDS, theme, seed, music: true }))));
      const bed = mean(levels);
      const top = BED_RANGE[1] + (BED_EXTRA[theme] ?? 0);
      row(theme, bed.toFixed(1), `${BED_RANGE[0]}..${top}`, verdict(bed >= BED_RANGE[0] && bed <= top + 0.05));
    }

    const effects = Object.entries(SOUNDS).filter(([name]) => !only.length || only.includes(name)).flatMap(([name, sound]) => (sound.forms ?? [{}]).map((detail) => ({
      name: [name, ...Object.entries(detail).map(([key, value]) => `${key} ${value}`)].join(' '),
      sound: name,
      target: sound.target,
      options: { effect: name, detail },
    })));
    const lines = only.length ? [] : PIP_LINES;
    const sounds = [...effects, ...lines.map(({ name, target, ...pip }) => ({ name, target, options: { pip } }))];
    console.log('');
    row('sound', 'punch', 'target', '', 'small');
    const off = new Map();
    for (const { name, sound, target, options } of sounds) {
      const punches = [];
      const small = [];
      for (const seed of SEEDS) {
        const heard = await take({ seconds: 2.6, seed, ...options });
        punches.push(punch(weigh(heard)));
        small.push(punch(smallSpeaker(heard)));
      }
      const level = mean(punches);
      const phone = mean(small);
      const heardOnPhone = !options.effect || phone >= target - SMALL_LOSS;
      row(name, level.toFixed(1), target, verdict(Math.abs(level - target) <= TOLERANCE && heardOnPhone), phone.toFixed(1));
      if (sound) off.set(sound, [...(off.get(sound) ?? []), target - level]);
    }

    if (process.argv.includes('--trim')) {
      console.log('');
      row('sound', 'trim');
      for (const [name, misses] of off) {
        const miss = (Math.min(...misses) + Math.max(...misses)) / 2;
        if (Math.abs(miss) > 0.5) row(name, (SOUNDS[name].trim * 10 ** (miss / 20)).toFixed(2));
      }
    }

    console.log('');
    row('in each place', 'quietest', 'loudest', '');
    for (const { name, options } of only.length ? [] : effects) {
      const punches = [];
      for (const theme of Object.keys(THEMES)) {
        const takes = [];
        for (const seed of SEEDS) takes.push(punch(weigh(await take({ seconds: 2.6, seed, theme, ...options }))));
        punches.push(mean(takes));
      }
      const [low, high] = [Math.min(...punches), Math.max(...punches)];
      row(name, low.toFixed(1), high.toFixed(1), verdict(high - low <= PLACE_SPREAD));
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(missed ? `\n${missed} target(s) missed` : '\nAll targets met');
  process.exitCode = missed ? 1 : 0;
}

await main();
