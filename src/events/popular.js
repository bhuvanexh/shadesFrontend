// "Popular" ordering for the Catalogue (Phase 26): what people are going to comes first, most going
// first; everything else is in a random order that stays put while the panel is open (one seed per
// visit), so the list doesn't reshuffle under someone's thumb. Pure; unit-tested.

/** A small string hash mixed with a numeric seed → a number in [0, 1). */
export const mix = (text, seed) => {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x85ebca6b);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};

/**
 * items with count(item) > 0 first (most first; `tie` breaks equal counts), then the rest shuffled
 * by `seed`. `id(item)` is a stable key so the same seed gives the same order.
 */
export const popularOrder = (items, { count, id, seed, tie }) => {
  const hot = [];
  const rest = [];
  for (const item of items) (count(item) > 0 ? hot : rest).push(item);
  hot.sort((a, b) => count(b) - count(a) || (tie ? tie(a, b) : 0));
  rest.sort((a, b) => mix(String(id(a)), seed) - mix(String(id(b)), seed));
  return [...hot, ...rest];
};
