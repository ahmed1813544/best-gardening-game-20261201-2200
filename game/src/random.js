// A tiny seeded random generator, so a screenshot seed always stages the same garden.

/** Mulberry32: a small, fast seeded PRNG. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    /** A float in [0, 1). */
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [0, max). */
    int(max) {
      return Math.floor(this.next() * max);
    },
    /** Pick one item from an array. */
    pick(items) {
      return items[this.int(items.length)];
    },
  };
}

/** Roll one of the weather kinds by its weight table, e.g. { sunny: 0.55, rain: 0.17 }. */
export function rollWeather(random, weights) {
  let roll = random.next();
  const kinds = Object.keys(weights);
  for (const kind of kinds) {
    roll -= weights[kind];
    if (roll <= 0) return kind;
  }
  return kinds[0];
}
