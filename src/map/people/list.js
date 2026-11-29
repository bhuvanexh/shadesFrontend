// People lists (area sheet, "In view", "Near me"; Phase 10). Pure; unit-tested.
import { stablePriority } from './data';

/** Lists a shade row rotates through, in order (owner, Phase 10: Music starts with albums). */
export const ROTATION = {
  music: ['album', 'artist', 'song'],
  film: ['film', 'director'],
  books: ['book', 'author'],
};

export const LIST_LABEL = {
  album: 'Albums',
  artist: 'Artists',
  song: 'Songs',
  film: 'Films',
  director: 'Directors',
  book: 'Books',
  author: 'Authors',
};

// /people/picks list ids → item kinds.
const LIST_KIND = {
  artists: 'artist',
  albums: 'album',
  songs: 'song',
  films: 'film',
  directors: 'director',
  books: 'book',
  authors: 'author',
};

/** /people/picks → { <id>: { album: ['Blonde', …], artist: [...], … } } (titles only). */
export const decodePicks = (payload) => {
  if (!payload?.people) return {};
  const kinds = (payload.lists || []).map((id) => LIST_KIND[id]);
  const titles = (payload.items || []).map(([title]) => title);
  return Object.fromEntries(
    Object.entries(payload.people).map(([id, lists]) => [
      id,
      Object.fromEntries(
        lists.map((list, i) => [kinds[i], list.map((t) => titles[t]).filter(Boolean)]),
      ),
    ]),
  );
};

/**
 * /people/picks?covers=1 → { <id>: { album: [{ title, kind, cover }…], … } }. `cover` is the image
 * URL, or null when the item has none.
 */
export const decodePickItems = (payload) => {
  if (!payload?.people) return {};
  const kinds = (payload.lists || []).map((id) => LIST_KIND[id]);
  const items = (payload.items || []).map(([title, , cover]) => ({ title, cover: cover || null }));
  return Object.fromEntries(
    Object.entries(payload.people).map(([id, lists]) => [
      id,
      Object.fromEntries(
        lists.map((list, i) => [
          kinds[i],
          list.map((t) => items[t] && { ...items[t], kind: kinds[i] }).filter(Boolean),
        ]),
      ),
    ]),
  );
};

/** The lists a row can show: ROTATION order, only lists with titles. */
export const rowLists = (picks, shade) =>
  (ROTATION[shade] || []).filter((kind) => picks?.[kind]?.length);

/**
 * Every title /people/picks returned for a shade, flattened in ROTATION order (Phase 11: the
 * preview sheet shows more than one pick per shade on a single truncated line). Up to
 * PICKS_PER_LIST (3) titles per list, so at most 9 for Music, 6 for Film/Books.
 */
export const flatTops = (picks, shade) =>
  (ROTATION[shade] || []).flatMap((kind) => picks?.[kind] || []);

/**
 * Stable value in [0, 1) per id, well mixed: ids made one after another (same prefix, last
 * characters differ) land far apart. stablePriority alone keeps those close together.
 */
const rowSeed = (id) => {
  let h = Math.floor(stablePriority(id) * 2 ** 32);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
};

/** Which list a row shows at `tick`: a stable random start per person, then in order. */
export const rotationIndex = (id, tick, n) => (n ? (Math.floor(rowSeed(id) * n) + tick) % n : 0);

/**
 * Is a point inside [west, south, east, north]? Handles a view that crosses the antimeridian
 * (west > east). No bounds = everywhere.
 */
export const inBounds = (bounds) => (person) => {
  if (!bounds) return true;
  const [w, s, e, n] = bounds;
  if (person.lat < s || person.lat > n) return false;
  return w <= e ? person.lng >= w && person.lng <= e : person.lng >= w || person.lng <= e;
};

/** Great-circle distance in km between two { lng, lat }. */
export const distanceKm = (a, b) => {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/**
 * Everyone but `origin`, nearest first, each with `km`. Dots are already placed inside ~1 km cells
 * (no raw coordinates anywhere), so distances are approximate by design.
 */
export const nearestTo = (people, origin) =>
  people
    .filter((p) => p.id !== origin.id)
    .map((p) => ({ ...p, km: distanceKm(origin, p) }))
    .sort((a, b) => a.km - b.km);

/** "< 1 km", "~3 km", "~12 km". */
export const distanceText = (km) => (km < 1 ? '< 1 km' : `~${Math.round(km)} km`);

/** A search box value as a plain lowercase name: trimmed, a leading @ dropped. */
export const normalizeQuery = (raw) =>
  String(raw || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();

/** People whose username contains the query (case-insensitive, leading @ ignored); no query = all. */
export const filterByName = (people, raw) => {
  const q = normalizeQuery(raw);
  return q ? people.filter((p) => p.username.toLowerCase().includes(q)) : people;
};

/** Self first, then by match priority (lower first). */
export const byPriority = (selfId) => (a, b) =>
  a.id === selfId ? -1 : b.id === selfId ? 1 : a.priority - b.priority;

/** Rows a picks request covers; the list asks for the chunks it shows. */
export const PICKS_CHUNK = 100;
export const chunksFor = (start, end) => {
  const out = [];
  for (let c = Math.floor(start / PICKS_CHUNK); c <= Math.floor(end / PICKS_CHUNK); c += 1)
    out.push(c);
  return out;
};
