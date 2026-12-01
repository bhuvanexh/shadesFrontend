// Our Delhi NCR areas on the device (Phase 14): the list comes once from GET /areas and is
// searched here, so typing never sends anything to a server. Pure helpers; unit-tested.

export const CITY_NAMES = {
  delhi: 'Delhi',
  noida: 'Noida',
  'greater-noida': 'Greater Noida',
  gurugram: 'Gurugram',
  faridabad: 'Faridabad',
  ghaziabad: 'Ghaziabad',
};

export const normaliseText = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** GET /areas rows [key, label, parentKey, city, lng, lat] → area objects (with a search key). */
export const decodeAreas = (rows = []) =>
  rows.map(([key, label, parentKey, city, lng, lat]) => ({
    key,
    label,
    parentKey: parentKey || null,
    city,
    lng,
    lat,
    search: normaliseText(`${label} ${CITY_NAMES[city] || ''}`),
    labelKey: normaliseText(label),
  }));

/**
 * Areas matching every typed word (in the label or the city), best first: the label starting with
 * the query, then a word of it starting with the query, then top-level areas, then shorter labels.
 */
export const searchAreas = (areas, query, limit = 8) => {
  const q = normaliseText(query);
  if (q.length < 2) return [];
  const words = q.split(' ');
  const scored = [];
  for (const a of areas) {
    if (!words.every((w) => a.search.includes(w))) continue;
    let s = 0;
    if (a.labelKey.startsWith(q)) s += 10;
    else if (` ${a.labelKey}`.includes(` ${q}`)) s += 6;
    if (!a.parentKey) s += 1;
    scored.push([s - a.label.length / 100, a]);
  }
  return scored
    .sort((x, y) => y[0] - x[0])
    .slice(0, limit)
    .map(([, a]) => a);
};

const distanceKm = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
};

/** The nearest area to a point within maxKm (top-level only when asked). Runs on the device. */
export const nearestArea = (areas, point, { maxKm = 4, topLevel = false } = {}) => {
  let best = null;
  for (const a of areas) {
    if (topLevel && a.parentKey) continue;
    const km = distanceKm(point, a);
    if (km <= maxKm && (!best || km < best.km)) best = { a, km };
  }
  return best?.a || null;
};
