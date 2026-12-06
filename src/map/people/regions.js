import { PEOPLE } from './config';
import { placeLabels } from './data';

// Clusters for the taste labels (Phase 10, owner): the close-up labels are the local areas the
// server sends (Connaught Place, Saket…). Zooming out, labels that would collide on screen merge
// into their curated region (South Delhi, Gurugram…), and when even the biggest regions can't fit
// into one "Delhi NCR" label. Counts always add up to the people on the map. Pure: no map, no
// network (the screen projection is passed in); unit-tested.

export const NCR_NAME = 'Delhi NCR';

/** Region anchors; an area belongs to the nearest one (lng, lat). */
export const REGIONS = [
  { name: 'Central Delhi', anchor: [77.215, 28.62] },
  { name: 'South Delhi', anchor: [77.2, 28.53] },
  { name: 'North Delhi', anchor: [77.21, 28.7] },
  { name: 'East Delhi', anchor: [77.28, 28.63] },
  { name: 'West Delhi', anchor: [77.1, 28.63] },
  { name: 'Gurugram', anchor: [77.05, 28.455] },
  { name: 'Noida', anchor: [77.35, 28.56] },
  { name: 'Ghaziabad', anchor: [77.4, 28.66] },
  { name: 'Faridabad', anchor: [77.31, 28.4] },
];

const KX = Math.cos((28.6 * Math.PI) / 180); // a degree of longitude is shorter than one of latitude

/** The region a [lng, lat] belongs to (nearest anchor, longitude scaled for the latitude). */
export const regionOf = ([lng, lat]) => {
  let best = REGIONS[0];
  let bestD = Infinity;
  for (const region of REGIONS) {
    const d = ((lng - region.anchor[0]) * KX) ** 2 + (lat - region.anchor[1]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = region;
    }
  }
  return best.name;
};

const ITEMS_MAX = 12;
const CHILDREN_FOR_ITEMS = 6;
const round5 = (v) => Math.round(v * 1e5) / 1e5;

/**
 * A merged label cycles through what its biggest member areas are known for: their items taken
 * round-robin (each area's best first), without repeats.
 */
const mergedItems = (children) => {
  const lists = [...children]
    .sort((a, b) => b.count - a.count)
    .slice(0, CHILDREN_FOR_ITEMS)
    .map((c) => c.items || []);
  const seen = new Set();
  const out = [];
  for (let i = 0; out.length < ITEMS_MAX && lists.some((l) => i < l.length); i += 1) {
    for (const list of lists) {
      const item = list[i];
      if (!item) continue;
      const key = `${item.kind}:${item.title}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item);
      if (out.length >= ITEMS_MAX) break;
    }
  }
  return out;
};

const merge = (id, level, name, children) => {
  const count = children.reduce((s, c) => s + c.count, 0);
  const at = (i) => round5(children.reduce((s, c) => s + c.center[i] * c.count, 0) / count);
  // The box around the areas inside, so a tap can zoom to where they separate (Phase 20).
  const lngs = children.map((c) => c.center[0]);
  const lats = children.map((c) => c.center[1]);
  const bounds = [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
  return {
    id,
    level,
    locality: name,
    count,
    center: [at(0), at(1)],
    bounds,
    items: mergedItems(children),
    // Faces of the biggest areas inside, for the label (Phase 38a).
    faces: [...children]
      .sort((a, b) => b.count - a.count)
      .flatMap((c) => c.faces || [])
      .slice(0, 3),
  };
};

/**
 * Merge the local areas (decodeAreas output) into 'region' or 'ncr' clusters, biggest first.
 * Each cluster: { id, level, locality (the name), count, center, items }.
 */
export const mergeAreas = (areas, level) => {
  if (!areas?.length) return [];
  if (level === 'ncr') return [merge('n:ncr', 'ncr', NCR_NAME, areas)];
  const byRegion = new Map();
  for (const area of areas) {
    const name = regionOf(area.center);
    if (!byRegion.has(name)) byRegion.set(name, []);
    byRegion.get(name).push(area);
  }
  return [...byRegion.entries()]
    .map(([name, children]) => merge(`r:${name}`, 'region', name, children))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
};

const REGIONS_THAT_MUST_FIT = 3; // if the biggest regions can't all be placed, show Delhi NCR instead
const regionId = (area) => `r:${regionOf(area.center)}`;

/**
 * Which labels to show right now. `levels` is { local, region, ncr } (mergeAreas outputs);
 * `project(center)` → { x, y } on screen; `inView(center, point)` says whether a label there
 * counts (on screen, clear of the app chrome); `box` is the label size { width, height, gap }.
 * Returns the clusters to draw, biggest first; the caller still places them with placeLabels.
 *   1. The biggest regions can't all be placed → one Delhi NCR label (if it's on screen).
 *   2. Otherwise start from local areas; any region whose local labels get dropped for lack of
 *      room is shown as its region label instead (a couple of rounds, then it settles).
 */
export const chooseClusters = (levels, { project, inView, box }) => {
  const { local, region, ncr } = levels;
  const visible = (list) =>
    list
      .map((area) => ({
        area,
        count: area.count,
        // Merged labels are compact (one line), so they fit closer together.
        h: area.level ? PEOPLE.levels.regionLabelHeight : undefined,
        ...project(area.center),
      }))
      .filter((c) => inView(c.area.center, c));
  const place = (list) => new Set(placeLabels(visible(list), box, Infinity).map((p) => p.area.id));

  if (ncr[0] && region.length > 1 && inView(ncr[0].center, project(ncr[0].center))) {
    const placed = place(region);
    const must = region.slice(0, REGIONS_THAT_MUST_FIT);
    if (must.some((r) => !placed.has(r.id))) return [ncr[0]];
  }

  const merged = new Set();
  const regionById = new Map(region.map((r) => [r.id, r]));
  const current = () => [
    ...region.filter((r) => merged.has(r.id)),
    ...local.filter((a) => !merged.has(regionId(a))),
  ];
  for (let round = 0; round < 3; round += 1) {
    const list = current();
    const placed = place(list);
    const before = merged.size;
    for (const c of visible(list)) {
      if (!placed.has(c.area.id) && !c.area.level && regionById.has(regionId(c.area))) {
        merged.add(regionId(c.area));
      }
    }
    if (merged.size === before) break;
  }
  return current().sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
};
