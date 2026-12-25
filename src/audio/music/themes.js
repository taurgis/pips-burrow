// The pieces of the game: one for the start screen and one per place on the hill. Pure, frozen data.
//
// Every theme fixes a key, a harmony scale (major, which holds the major
// pentatonic, so no melody or effect note ever clashes), a calm tempo, the
// instruments and how loud each layer is. All have a written tune (tunes.js). There is no drum: this is music to think by.

import { TUNES } from './tunes.js';

const deepFreeze = (value) => {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
};

const LAYERS = { pad: 1, keys: 1, arp: 0.75, melody: 0.85, counter: 1, bass: 0.6, shaker: 0.35, tick: 0.3, bell: 0.35, fill: 0.3 };
/** A song writes its own loudness into every note; these only turn a whole layer down. */
const SONG_LAYERS = { pad: 1, keys: 1, arp: 1, melody: 1, counter: 1, bass: 1, shaker: 1, tick: 1, bell: 1, fill: 1 };

const make = ({ layers = {}, ...theme }) => ({
  melody: 'pentatonic', swing: 0, reverb: 0.34, leadOctave: 12, cadence: 4, ...theme, layers: { ...LAYERS, ...layers },
});

/**
 * A theme with a written tune (tunes.js). `band` says which instrument does what;
 * `low` is the weight of the bass; `level` turns the whole theme up or down.
 */
const song = (id, { band, level = 1, reverb, home }) => {
  const { tonic, bpm, beats, chords, tune } = TUNES[id];
  const layers = Object.fromEntries(Object.entries(SONG_LAYERS).map(([name, weight]) => [name, weight * level]));
  return make({ id, tonic, bpm, harmony: 'major', reverb, home, swing: (band.swing ?? 0) * 2, layers, song: { beats, chords, tune, band } });
};

export const THEMES = deepFreeze({
  // Start screen: thumb piano over plucked guitar, a small shaker.
  menu: song('menu', {
    reverb: 0.38, level: 1.472,
    band: { lead: 'kalimba', lead2: 'marimba', keys: 'pizz', arp: 'pizz', counter: 'clarinet', top: 'celesta', shaker: true, swing: 0.05, pad: true, low: 0.62 },
  }),
  // Flower meadow: a bouncing marimba, plucked strings, a wood block.
  meadow: song('meadow', {
    reverb: 0.32, level: 1.419,
    band: { lead: 'marimba', lead2: 'kalimba', keys: 'pizz', arp: 'pizz', counter: 'felt', top: 'celesta', wood: true, pad: true, low: 0.62 },
  }),
  // Vegetable garden: a cheeky clarinet, ukulele, a brush, a light swing.
  patch: song('patch', {
    reverb: 0.32, level: 1.609,
    band: { lead: 'clarinet', lead2: 'marimba', keys: 'pizz', arp: 'pizz', counter: 'felt', top: 'celesta', shaker: true, pad: true, swing: 0.14, low: 0.66 },
  }),
  // Under the tree roots: celesta on tiptoe, a low clarinet, wooden taps.
  roots: song('roots', {
    reverb: 0.5, level: 1.239,
    band: { lead: 'celesta', lead2: 'kalimba', keys: 'pizz', arp: 'kalimba', counter: 'clarinet', top: 'celesta', wood: true, pad: true, low: 0.58 },
  }),
  // The stream, three quarter time: flute over a harp.
  stream: song('stream', {
    reverb: 0.48, level: 0.836,
    band: { lead: 'flute', lead2: 'felt', keys: 'pizz', arp: 'kalimba', counter: 'clarinet', top: 'celesta', pad: true, low: 0.58 },
  }),
  // Autumn wood: a marching clarinet for the bassoon, short strings, a hand drum.
  autumn: song('autumn', {
    reverb: 0.34, level: 1.443,
    band: { lead: 'clarinet', lead2: 'marimba', keys: 'pizz', arp: 'pizz', counter: 'felt', top: 'celesta', wood: true, pad: true, low: 0.66 },
  }),
  // Evening in the burrow: the celesta as a music box, soft piano.
  evening: song('evening', {
    reverb: 0.5, level: 1.569,
    band: { lead: 'celesta', lead2: 'felt', keys: 'pad', arp: 'kalimba', counter: 'clarinet', top: 'celesta', low: 0.55 },
  }),
  // Party on the hill: the organ as an accordion, marimba for the xylophone.
  feast: song('feast', {
    reverb: 0.34, level: 1.124,
    band: { lead: 'organ', lead2: 'marimba', keys: 'pizz', arp: 'pizz', counter: 'felt', top: 'celesta', shaker: true, wood: true, swing: 0.05, pad: true, low: 0.62 },
  }),
});

/** The start screen, the map and Pip's hill play `menu`; every place has a theme of its own name. */
export function themeForScene(scene) {
  return Object.prototype.hasOwnProperty.call(THEMES, scene) ? scene : 'menu';
}
