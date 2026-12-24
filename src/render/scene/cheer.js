/**
 * @file A family that is together celebrates where it stands, and at the end
 * everybody does. Each animal has its own way (render/figures/). Families take
 * turns: never two in one beat, and within a family one starts after the other.
 * Who lies down to sleep sleeps on.
 */

/** @typedef {import('../../contracts.js').Pose} Pose */
/** @typedef {import('../../contracts.js').Figure} Figure */
/** @typedef {import('../../contracts.js').Hill} Hill */
/** @typedef {import('../../contracts.js').State} State */

/** Seconds of one family's turn, and how much later each next one of it starts. */
const BEAT_S = 1;
const LATER_S = 0.07;

export function createCheer() {
  /** Who celebrates, group after group. @type {number[][]} */
  let beats = [];
  let t = 0;

  function play(/** @type {number[][]} */ groups) {
    beats = groups.filter((group) => group.length);
    t = 0;
  }

  return {
    /** Homes that a push has made right. @param {Hill} hill @param {State} state @param {number[]} homes */
    closed(hill, state, homes) {
      play(homes.map((i) => hill.homes[i].spots.map((spot) => state.spots[spot])));
    },
    /** Everybody, family after family; who has no family comes last. @param {readonly Figure[]} crew @param {State} state */
    party(crew, state) {
      /** @type {Map<string, number[]>} */
      const families = new Map();
      for (const id of [...state.spots, ...state.out]) {
        const { animal } = crew[id];
        const key = ['pip', 'squirrel', 'mouse', 'badger'].includes(animal) ? 'friends' : animal;
        families.set(key, [...(families.get(key) ?? []), id]);
      }
      const friends = families.get('friends') ?? [];
      families.delete('friends');
      play([...families.values(), friends]);
    },
    stop() {
      beats = [];
    },
    get active() { return beats.length > 0; },
    /** @param {number} dt */
    step(dt) {
      if (!beats.length) return;
      t += dt;
      if (t >= beats.length * BEAT_S) beats = [];
    },
    /** @param {Map<number, Pose>} poses */
    apply(poses) {
      const beat = Math.floor(t / BEAT_S);
      beats[beat]?.forEach((id, i) => {
        const wait = i * LATER_S;
        const k = (t - beat * BEAT_S - wait) / (BEAT_S - wait);
        const pose = poses.get(id);
        // Whoever lies down (`how` is 'nest') stays asleep.
        if (pose && pose.how !== 'nest' && k > 0 && k < 1) poses.set(id, { ...pose, how: 'cheer', k });
      });
    },
  };
}
