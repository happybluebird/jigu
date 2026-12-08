// Deterministic random numbers. Every puzzle is derived from a text seed
// ("sudoku|hard|2026-12-01|1"), so every player on Earth gets the same grid.
// Integer math only: the output is identical in every JavaScript engine.

// Bump when any generator changes: saved progress must never meet a different puzzle.
export const GEN = 1;
// The seed of a daily puzzle. The play page and the print page must agree on it.
export const dailySeed = (game, level, date) => `${game}|${level}|${date}|${GEN}`;

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.pick = (arr) => arr[next.int(arr.length)];
  next.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = next.int(i + 1);
      const t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  };
  return next;
}
