// random.js — a tiny seeded PRNG (mulberry32) plus the helpers the world builder and the
// encounter dice use. One seed drives everything, so the same seed always builds the same pass
// and the same dice always fall the same way.

export function createRandom(seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** Integer in [min, max). */
    int(min, max) { return min + Math.floor(next() * (max - min)); },
    /** Pick one element of an array. */
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    /** True with probability p. */
    chance(p) { return next() < p; },
    /** In-place Fisher-Yates shuffle, returns the array. */
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    },
  };
}

/** The quest a seed sets: seed % 3, so the seed alone decides relic / curse / beast. */
export function questIndexFor(seed) { return ((seed % 3) + 3) % 3; }
