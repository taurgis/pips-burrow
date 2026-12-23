// The tunes of Pip's Burrow. To correct a note, change it here.
//
// Tunes taken from music generated with Google Flow Music (AI), cleaned up with
// software and by AI. No recording is used: the game plays these notes itself.
// We claim no rights in the tunes (public/THIRD_PARTY_NOTICES.txt).
//
// Each theme has eight bars: a question of four bars that stays open on the V,
// and an answer of four bars that comes home to the I. A bar is written as
// "step:note" pairs; a bar has 16 steps (12 in three quarter time). A note
// lasts until the next one, also over the bar line. "14:-" is a breath.
// `chords` are degrees of the major scale (0 = I, 4 = V), two for each bar:
// before step 8 and from step 8 on.

const PITCH = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

const midiOf = (name) => {
  const [, pitch, octave] = /^([A-G][b#]?)(\d)$/.exec(name);
  return PITCH[pitch] + 12 * (Number(octave) + 1);
};

/** The written bars as notes `[step from the start, midi, length in steps]`. */
function notesOf(bars, stepsPerBar) {
  const written = bars.flatMap((bar, i) => bar.split(' ').map((token) => {
    const [step, name] = token.split(':');
    return [i * stepsPerBar + Number(step), name === '-' ? null : midiOf(name)];
  }));
  const end = bars.length * stepsPerBar;
  return written
    .map(([step, midi], i) => [step, midi, (written[i + 1]?.[0] ?? end) - step])
    .filter(([, midi]) => midi !== null);
}

const tune = ({ tonic, bpm, beats = 4, chords, bars }) => ({ tonic, bpm, beats, chords, tune: notesOf(bars, beats * 4) });

export const TUNES = {
  // Burrow Hill
  menu: tune({
    tonic: 60, bpm: 92,
    chords: [[0, 5], [1, 4], [3, 0], [0, 4], [0, 3], [1, 4], [0, 3], [4, 0]],
    bars: [
      '0:E5 4:C5 10:C5 14:E5', '0:F5 8:F5 10:E5 12:F5 14:G5', '0:A5 4:G5 8:F5 12:E5', '0:C5 6:C5 10:G4 12:C5 14:D5',
      '0:C5 4:C5 6:E5 8:F5 10:C5 12:E5', '0:D5 4:D5 6:F5 8:G5 10:B4', '0:E5 2:C5 4:E5 6:G5 8:A5 10:F5 12:G5', '0:G5 4:E5 8:D5 12:C5 14:-',
    ],
  }),
  // Sunny Meadow
  meadow: tune({
    tonic: 60, bpm: 100,
    chords: [[3, 4], [0, 4], [0, 0], [4, 4], [5, 4], [0, 0], [3, 0], [4, 0]],
    bars: [
      '0:C5 4:F5 6:D5 7:E5 8:D5 12:G4 14:B4', '0:G5 2:E5 3:F5 4:G5 6:G5 7:F5 8:E5 10:D5 11:C5 12:D5 14:G4', '0:E5 2:C5 4:G5 6:E5 7:F5 8:G5 10:C5 12:E5 14:C5', '0:F5 1:G5 2:F5 3:E5 4:D5 6:G4 8:B4 12:D5 14:G5',
      '0:C6 2:C6 4:B5 6:A5 8:B5 12:G5', '0:G5 4:E5 6:F5 8:G5 10:E5 12:F5 14:G5', '0:A5 4:E5 6:F5 8:G5 12:E5', '0:D5 4:E5 6:D5 8:C5 12:C5 14:-',
    ],
  }),
  // Sneaky Paws
  patch: tune({
    tonic: 65, bpm: 96,
    chords: [[5, 2], [1, 4], [3, 2], [0, 4], [5, 2], [1, 4], [3, 4], [0, 0]],
    bars: [
      '0:D5 2:A5 4:F5 6:D5 8:E5 10:D5 11:C5 14:C5', '0:G5 4:G5 8:F5 12:E5', '0:F5 2:F5 6:D5 8:E5 11:C5 14:A4', '0:C5 4:A4 10:F5 12:E5',
      '0:D5 2:A5 4:F5 6:D5 8:E5 10:D5 11:C5 14:C5', '0:G5 4:F5 8:E5 10:C5', '0:D5 2:Bb4 4:Bb4 6:F4 8:G4', '0:A4 4:C5 6:E5 8:F5 14:-',
    ],
  }),
  // Root Tunnels
  roots: tune({
    tonic: 58, bpm: 85,
    chords: [[5, 1], [2, 2], [5, 1], [2, 4], [5, 1], [2, 2], [3, 3], [1, 0]],
    bars: [
      '0:G5 4:Bb5 6:G5 8:C5 10:Eb5 12:G5', '0:F5 4:A5 8:D5 10:F5 12:A5', '0:G5 4:Bb5 6:G5 8:C5 10:Eb5 12:G5 14:Bb5', '0:A5 4:D5 6:F5 8:A4 10:C5 12:F5 14:A5',
      '0:G5 2:A5 4:Bb5 6:G5 8:C5 10:Eb5 12:G5', '0:F5 4:A5 8:D5 10:F5 12:A5', '0:G5 2:Bb5 4:G5 6:Eb5 8:G5 10:Bb5 12:G5 14:Eb5', '0:C5 4:Eb5 6:C5 8:D5 14:-',
    ],
  }),
  // Streamside Lullaby
  stream: tune({
    tonic: 65, bpm: 83, beats: 3,
    chords: [[5, 5], [3, 1], [2, 2], [2, 4], [2, 1], [0, 0], [3, 3], [4, 0]],
    bars: [
      '0:A4 2:E5 4:F5 6:G5 8:F5 10:A5', '0:Bb5 6:A5 8:G5 10:F5', '0:E5 8:A4', '0:E5 6:E5 8:D5 10:C5',
      '0:A4 2:C5 4:E5 6:G5 8:A5 10:Bb5', '0:A5 6:G5 8:F5 10:E5', '0:F5 8:F5 10:D5', '0:E5 4:G5 8:F5 10:-',
    ],
  }),
  // Brave March
  autumn: tune({
    tonic: 65, bpm: 101,
    chords: [[0, 3], [5, 4], [0, 0], [5, 4], [0, 3], [5, 4], [0, 0], [4, 0]],
    bars: [
      '0:F4 6:A4 8:Bb4 12:C5', '0:D5 6:A4 7:Bb4 8:G4 14:A4', '0:F4 2:A4 4:C5 7:Bb4 8:A4 14:E4', '0:D4 8:G4 10:C5 12:Bb4 14:G4',
      '0:F4 6:A4 8:Bb4 12:C5', '0:D5 6:A4 7:Bb4 8:G4 14:A4', '0:F4 2:A4 4:C5 7:Bb4 8:A4 14:F4', '0:G4 4:A4 6:G4 8:F4 14:-',
    ],
  }),
  // Glow in Burrow
  evening: tune({
    tonic: 62, bpm: 76,
    chords: [[0, 0], [5, 0], [5, 0], [3, 4], [0, 0], [5, 0], [5, 0], [4, 0]],
    bars: [
      '0:D5 2:F#5 3:G5 4:A5 6:F#5 8:G5 10:A5 11:G5 12:F#5 14:E5', '0:D5 4:B4 5:C#5 6:D5 8:F#5 10:A5 11:G5 12:F#5 13:A5 14:C#5', '0:B4 2:F#5 6:A4 8:A4 10:D5 12:C#5 14:A4', '0:G4 4:A4 6:B4 8:A4 12:E4 14:A4',
      '0:D5 2:F#5 3:G5 4:A5 6:F#5 8:G5 10:A5 11:G5 12:F#5 14:E5', '0:D5 4:B4 5:C#5 6:D5 8:F#5 10:A5 11:G5 12:F#5 13:A5 14:C#5', '0:B4 2:F#5 6:A4 8:A4 10:D5 12:C#5 14:D5', '0:G5 4:F#5 6:E5 8:D5 14:-',
    ],
  }),
  // Hillside Homecoming
  feast: tune({
    tonic: 67, bpm: 104,
    chords: [[0, 0], [5, 5], [3, 0], [0, 4], [0, 0], [5, 5], [3, 0], [0, 0]],
    bars: [
      '0:D5 1:F#5 2:G5 3:A5 4:B5 6:D5 8:E5 10:D5 12:B5 14:A5', '0:A5 3:G5 6:E5 14:D5', '0:E5 2:F#5 3:G5 4:A5 6:C6 8:B5 10:A5 12:G5 14:F#5', '0:G5 4:D5 8:G5 9:F#5 10:E5 12:D5 14:-',
      '0:D5 1:F#5 2:G5 3:A5 4:B5 6:D5 8:E5 10:D5 12:B5 14:A5', '0:A5 3:G5 6:E5 14:D5', '0:E5 2:F#5 3:G5 4:A5 6:C6 8:B5 10:A5 12:G5 14:F#5', '0:G5 4:D5 6:E5 7:F#5 8:G5 12:D5 14:-',
    ],
  }),
};
