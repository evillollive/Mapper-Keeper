// Seeded random numbers: the same seed always gives the same visit to the app.
export function makeRng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = max => Math.floor(next() * max);
  return {
    next, int,
    pick: list => list[int(list.length)],
    chance: probability => next() < probability,
    weighted(items) {
      let at = next() * items.reduce((sum, item) => sum + (item.weight ?? 1), 0);
      return items.find(item => (at -= item.weight ?? 1) < 0) ?? items.at(-1);
    },
  };
}
