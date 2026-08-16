// Deterministic PRNG for asset generation. Never used at runtime by the engine,
// but assets must rebuild byte-identically, so Math.random() is banned here too.

/** @param {number} seed */
export function createRandom(seed) {
  let state = seed >>> 0 || 0x9e3779b9;
  return {
    /** @returns {number} 0..1 */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** @param {number} min @param {number} max inclusive */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** @param {number} amount */
    signed(amount) {
      return (this.next() * 2 - 1) * amount;
    },
    /** @template T @param {T[]} items @returns {T} */
    pick(items) {
      return items[Math.floor(this.next() * items.length) % items.length];
    },
  };
}
