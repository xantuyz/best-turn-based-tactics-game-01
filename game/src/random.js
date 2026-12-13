// Deterministic seeded random generator so every battle replays fairly from its seed.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (pct) => next() * 100 < pct,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
  };
}
export function seedFromQuery(search) {
  const m = /[?&]seed=(\d+)/.exec(search || '');
  return m ? parseInt(m[1], 10) : 20261213;
}
