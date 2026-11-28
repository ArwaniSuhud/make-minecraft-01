// Seeded randomness for SKYROOT. One small generator drives island shapes, trees, caves and the
// screenshot scenes, so the same seed always makes the same sky. The helpers turn a coordinate
// into a number in [0, 1) without keeping any state, for cheap stable noise.

/** mulberry32: the same seed gives the same stream of numbers in [0, 1). */
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number in [0, n) from a random source. */
export function randInt(random, n) {
  return Math.floor(random() * n);
}

/** A stable hash of three integers, as a number in [0, 1). */
export function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth 1D value noise, used for the islands' rims. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash3(i, seed, 0) * (1 - u) + hash3(i + 1, seed, 0) * u;
}

/** Two smooth octaves of value noise, in roughly [-1, 1]. */
export function wobble(x, seed) {
  return (noise1(x, seed) - 0.5) * 2 * 0.65 + (noise1(x * 2.7, seed + 11) - 0.5) * 2 * 0.35;
}
