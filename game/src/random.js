// Seeded randomness for Turkey Run: one tiny generator, one job.
// Every run with the same seed builds the same world, so a screenshot
// query (?seed=7) and an autopilot test replay exactly.

// mulberry32: small, fast, deterministic.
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

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Chance helper: true with probability p (0..1).
export function chance(rng, p) {
  return rng() < p;
}
