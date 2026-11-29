// Shapes for cover tiles (Phase 12c). Pure, so they are unit-tested.

const POSTER_KINDS = new Set(['film', 'book']);
const PERSON_KINDS = new Set(['artist', 'director', 'author']);

/**
 * Artists, directors and authors never get a tile (spec §5.2: no images of people, and no
 * made-up stand-ins either): their rows are the name with its subtitle (genre, known for, best
 * known work) underneath.
 */
export const hasTile = (kind) => !PERSON_KINDS.has(kind);

/** The tile's box inside a size × size slot: squares fill it, posters are 2:3 at full height. */
export const tileBox = (kind, size) =>
  POSTER_KINDS.has(kind)
    ? { width: Math.round((size * 2) / 3), height: size }
    : { width: size, height: size };
