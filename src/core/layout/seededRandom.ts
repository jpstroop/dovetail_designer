const GOLDEN = 0x6d2b79f5;
const RANGE = 4294967296;

/**
 * A small seeded random number generator (mulberry32): each call gives the next number from 0 up
 * to but not including 1, the same sequence for the same seed.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + GOLDEN) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / RANGE;
  };
}
