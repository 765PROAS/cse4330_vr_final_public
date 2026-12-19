// Catch latency experiment - trial scheduling helpers (implementation plan §3.4).
// M1: seeded random numbers. M4 (2026-12-03): the block order of each participant (Williams Latin
// square, plan §3.4) and the seed of each block.

(function (root) {
  // mulberry32: small seeded PRNG, returns floats in [0, 1). Same seed -> same sequence (plan §3.4).
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const uniform = (rng, lo, hi) => lo + (hi - lo) * rng();
  const randInt = (rng, n) => Math.min(n - 1, Math.floor(rng() * n));
  function shuffle(rng, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = randInt(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Block order (plan §3.4). Delay levels 1-4 = 0 / 25 / 50 / 100 ms; each row is a Williams square row:
  // every level once in every position, and every ordered pair of neighbours once over the 4 rows.
  // P1, P5, P9 share a row (4 rows only); odd participants do task A first, even ones task B first.
  // Participant 0 (pilot) follows P1. Returns 8 blocks [task 'A'|'B', delayMs].
  const LEVELS = [0, 25, 50, 100];
  const WILLIAMS = [[1, 2, 4, 3], [2, 3, 1, 4], [3, 4, 2, 1], [4, 1, 3, 2]];
  function blockOrder(participant) {
    const p = Math.max(1, Math.round(+participant || 0));
    const delays = WILLIAMS[(p - 1) % 4].map(k => LEVELS[k - 1]);
    const tasks = p % 2 === 1 ? ['A', 'B'] : ['B', 'A'];
    return tasks.flatMap(task => delays.map(d => [task, d]));
  }
  // seed of a planned block: participant x 1000 + block number (plan §3.4), the same on every rerun
  const blockSeed = (participant, blockNo) => Math.round(+participant || 0) * 1000 + Math.round(+blockNo || 0);

  root.CatchTrials = { mulberry32, uniform, randInt, shuffle, blockOrder, blockSeed, LEVELS, WILLIAMS };
})(typeof window !== 'undefined' ? window : globalThis);
