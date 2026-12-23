/**
 * @file How a guest moves over time: easing, tracks of numbers and flights
 * through points. Everything follows from the time alone, so that a picture can
 * be asked for at any moment.
 */

export const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `from`, 1 after `to`, smooth between. */
export const ease = (from, to, x) => {
  const k = clamp((x - from) / (to - from));
  return k * k * (3 - 2 * k);
};
/** Up at `from`, held, and down again by `to`, each way in `ramp` seconds. */
export const during = (from, to, x, ramp = 0.3) => ease(from, from + ramp, x) * (1 - ease(to - ramp, to, x));
/** Up and down again between `from` and `to`. */
export const arch = (from, to, x) => Math.sin(Math.PI * clamp((x - from) / (to - from)));

/** A number from 0 to 1 that stays the same for the same two. */
export function chance(a, b) {
  const v = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * A number that goes from one value to the next, resting at each. `keys` are
 * `[time, value]` in order; before the first and after the last it holds still.
 * @param {number} t @param {number[][]} keys
 */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    if (t <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ease(keys[i - 1][0], keys[i][0], t));
  }
  return keys[keys.length - 1][1];
}

/**
 * A flight through points, without a corner and without a stop on the way.
 * `keys` are `[time, x, y, z]` in order. It sets off from the first and comes to
 * rest at the last; where two keys in a row are at the same point, it waits.
 * @param {number} t @param {number[][]} keys @param {number[]} [out]
 */
export function flight(t, keys, out = [0, 0, 0]) {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i += 1;
  const [a, b] = [keys[i - 1], keys[i]];
  const span = b[0] - a[0] || 1;
  const u = clamp((t - a[0]) / span);
  for (let axis = 1; axis <= 3; axis += 1) {
    // The speed at each key: none at the ends and at a rest, else from its neighbours.
    const speed = (j) => {
      const [p, q, r] = [keys[j - 1], keys[j], keys[j + 1]];
      if (!p || !r) return 0;
      if (same(p, q) || same(q, r)) return 0;
      return (r[axis] - p[axis]) / (r[0] - p[0]);
    };
    const [m0, m1] = [speed(i - 1) * span, speed(i) * span];
    const [u2, u3] = [u * u, u * u * u];
    out[axis - 1] = (2 * u3 - 3 * u2 + 1) * a[axis] + (u3 - 2 * u2 + u) * m0
      + (-2 * u3 + 3 * u2) * b[axis] + (u3 - u2) * m1;
  }
  return out;
}

const same = (a, b) => a[1] === b[1] && a[2] === b[2] && a[3] === b[3];

/**
 * A step aside now and then: in each `slot` seconds at most one of `doings`,
 * picked by `[name, share]`. Returns the name, how far it is in (0 to 1, smooth)
 * and the seconds since the slot began.
 * @param {number} t @param {number} seed who @param {[string, number][]} doings
 */
export function fidget(t, seed, doings, slot = 4) {
  const at = t / slot + seed * 0.618;
  const n = Math.floor(at);
  let pick = chance(seed, n);
  const what = doings.find(([, share]) => (pick -= share) < 0)?.[0] ?? null;
  return { what, much: during(0.1, 0.86, at - n, 0.16), t: (at - n) * slot, side: chance(seed + 9, n) < 0.5 ? -1 : 1 };
}

/** Eyes: 1 open, down to 0.1 for a blink now and then. */
export function blink(t, seed) {
  const at = t / 3.1 + chance(seed, 3);
  return 1 - 0.9 * arch(0, 0.06, at - Math.floor(at));
}
