// Decoding the compact /people payloads and turning them into map data. Pure; unit-tested.
import { SHADE_ORDER } from './config';

export const KIND_SHADE = {
  artist: 'music',
  album: 'music',
  song: 'music',
  film: 'film',
  director: 'film',
  book: 'books',
  author: 'books',
};
// [title, kind] (dots) or [title, kind, id] (areas, Phase 37).
const toItem = (entry) =>
  entry
    ? {
        title: entry[0],
        kind: entry[1],
        shade: KIND_SHADE[entry[1]],
        ...(entry[2] && { id: entry[2] }),
      }
    : null;

/**
 * /people/dots → [{ id, username, avatarId, lng, lat, shades: ['music', …], tops: { music: item|null, … },
 *   founding, guest, pronouns, locality, area, priority }]
 */
export const decodeDots = (payload) => {
  if (!payload?.people) return [];
  const shadeIds = payload.shades || SHADE_ORDER;
  const items = (payload.items || []).map(toItem);
  return payload.people.map((row) => {
    const [id, username, avatarId, lng, lat, mask, tops, founding, guest, pronouns, loc, area] =
      row;
    const shades = shadeIds.filter((_, i) => mask & (1 << i));
    return {
      id,
      username,
      avatarId,
      lng,
      lat,
      shades,
      tops: Object.fromEntries(shadeIds.map((s, i) => [s, tops[i] >= 0 ? items[tops[i]] : null])),
      founding: founding || 0,
      guest: Boolean(guest),
      pronouns: pronouns || '',
      locality: payload.localities?.[loc] || 'Delhi NCR',
      area: payload.areas?.[area] || null,
      priority: stablePriority(id),
    };
  });
};

/** /people/areas → [{ id, center, count, locality, items: [{ title, kind, shade, id }] }] */
export const decodeAreas = (payload) => {
  if (!payload?.areas) return [];
  const items = (payload.items || []).map(toItem);
  return payload.areas.map((area) => ({
    ...area,
    items: area.items.map((i) => items[i]).filter(Boolean),
  }));
};

/**
 * Stable pseudo-random priority in [0, 1) per person (FNV-1a of the id). Lower = placed first.
 * Phase 5 replaces it with the match score.
 */
export const stablePriority = (id) => {
  let h = 0x811c9dc5;
  const s = String(id);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 2 ** 32;
};

export const inShade = (shade) => (person) => shade === 'all' || person.shades.includes(shade);

/** The item a person's pill shows: their #1 in the active shade; in All, their first filled shade. */
export const pillItem = (person, shade) => {
  if (shade !== 'all') return person.tops[shade] || null;
  for (const s of SHADE_ORDER) if (person.tops[s]) return person.tops[s];
  return null;
};

/**
 * The ring around a person's face (Phase 38a): their own dot is 'self'; otherwise the active
 * shade, or in All the first shade they filled (music, film, books).
 */
export const ringOf = (person, shade, selfId) => {
  if (person.id === selfId) return 'self';
  if (shade !== 'all') return shade;
  return SHADE_ORDER.find((s) => person.shades.includes(s)) || 'music';
};

/** GeoJSON for the dots source. */
export const peopleGeoJSON = (people, { selfId = null, shade = 'all' } = {}) => ({
  type: 'FeatureCollection',
  features: people.map((p) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
    properties: {
      id: p.id,
      username: p.username,
      priority: p.id === selfId ? -1 : p.priority,
      self: p.id === selfId,
      founding: p.founding > 0,
      avatarId: p.avatarId || 'av01',
      ring: ringOf(p, shade, selfId),
    },
  })),
});

/**
 * A few faces for each area's taste label (Phase 38a): the avatars of its first people in the
 * label order (best match first when scores are known). Pure.
 */
export const withAreaFaces = (areas, people, max = 3) => {
  if (!areas?.length) return areas || [];
  const byArea = new Map();
  for (const p of [...(people || [])].sort((a, b) => a.priority - b.priority)) {
    if (!p.area || !p.avatarId) continue;
    const list = byArea.get(p.area) || [];
    if (list.length < max) list.push(p.avatarId);
    byArea.set(p.area, list);
  }
  return areas.map((a) => ({ ...a, faces: byArea.get(a.id) || [] }));
};

/**
 * Greedy placement of label boxes in screen space, highest count first, never overlapping.
 * A candidate may carry its own width (w) and height (h); boxes sit above their anchor point.
 */
export const placeLabels = (candidates, { width, height, gap = 0 }, max) => {
  const placed = [];
  const sorted = [...candidates].sort((a, b) => b.count - a.count);
  for (const c of sorted) {
    if (placed.length >= max) break;
    const w = c.w || width;
    const box = { x1: c.x - w / 2, x2: c.x + w / 2, y1: c.y - (c.h || height), y2: c.y };
    const clash = placed.some(
      ({ box: o }) =>
        box.x1 < o.x2 + gap && o.x1 < box.x2 + gap && box.y1 < o.y2 + gap && o.y1 < box.y2 + gap,
    );
    if (!clash) placed.push({ ...c, box });
  }
  return placed;
};

/**
 * Match scores reorder people (spec §7.2): anyone with a score comes before anyone without, best
 * match first (priority −0.99…0, lower = placed first); the rest keep their stable 0…1 order.
 * `scores` maps id → percent (null while a request is in flight).
 */
export const withMatchPriority = (people, scores) =>
  people.map((p) => {
    const percent = scores?.[p.id];
    return percent === null || percent === undefined
      ? p
      : { ...p, match: percent, priority: -0.001 - 0.99 * (percent / 100) };
  });
