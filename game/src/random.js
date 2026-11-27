// random.js — a tiny seeded deterministic RNG (mulberry32).
// The same seed always deals the same obstacle field, so screenshots
// taken with ?seed=1 are reproducible and the world is provably fair:
// the spawn schedule is a pure function of distance, never of frame rate.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a value in [min, max) from a rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array with a rng function.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// Integer in [min, max] inclusive.
export function intIn(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
