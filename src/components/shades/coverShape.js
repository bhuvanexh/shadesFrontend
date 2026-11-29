// Shapes and stand-ins for cover tiles (Phase 12c). Pure, so they are unit-tested.

const POSTER_KINDS = new Set(['film', 'book']);
const PERSON_KINDS = new Set(['artist', 'director', 'author']);

/**
 * The tile's box inside a size × size slot: squares fill it, posters are 2:3 at full height,
 * people are a circle a little smaller than the slot (a full-size circle looks bigger than a
 * square of the same width).
 */
export const tileBox = (kind, size) => {
  if (POSTER_KINDS.has(kind))
    return { width: Math.round((size * 2) / 3), height: size, round: false };
  if (PERSON_KINDS.has(kind)) {
    const d = Math.round(size * 0.9);
    return { width: d, height: d, round: true };
  }
  return { width: size, height: size, round: false };
};

/**
 * Up to two initials for a name: "Seedhe Maut" → "SM", "Drake" → "D", "A. R. Rahman" → "AR",
 * "Shankar–Ehsaan–Loy" → "SE". Letters in any script; nothing usable → "·".
 */
export const initials = (name = '') => {
  const words = String(name)
    .split(/[\s\-–—_/.&,]+/u)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  if (!words.length) return '·';
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0].toLocaleUpperCase());
  return letters.join('');
};
