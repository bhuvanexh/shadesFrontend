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

/** Fewest real covers a person-preview strip needs before it is shown at all. */
export const MIN_REAL_COVERS = 2;

/**
 * The strip of covers in the person preview: only picks that really have a cover (no stand-ins
 * there; a strip of made-up tiles is clutter), and only when at least `floor` of them do. At most
 * `max` tiles; when more covers exist the last slot becomes "+n".
 * → { tiles: [pick, …], more: n }
 */
export const previewShelf = (picks, { max = 5, floor = MIN_REAL_COVERS } = {}) => {
  const covered = picks.filter((e) => hasTile(e.kind) && e.cover);
  if (covered.length < floor) return { tiles: [], more: 0 };
  const fits = covered.length <= max ? covered.length : max - 1;
  return { tiles: covered.slice(0, fits), more: covered.length - fits };
};
