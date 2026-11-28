// "Nothing here" (Phase 10): when the settled view is empty, find the nearest people or plans to
// where the user is looking, so a pill can say what is there and take them to it. Pure; runs on the
// data already loaded for the map, once per settle (spec §17), never per frame.
import { distanceKm } from './people/list';
import { kmText } from '../events/nearby';

const COMPASS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
];

const valid = (p) => Number.isFinite(p?.lng) && Number.isFinite(p?.lat);

/** Centre of a [w, s, e, n, …] view (works across the antimeridian). */
export const viewCenter = (bounds) => {
  const [w, s, e, n] = bounds;
  const east = e < w ? e + 360 : e;
  let lng = (w + east) / 2;
  if (lng > 180) lng -= 360;
  return { lng, lat: (s + n) / 2 };
};

/** Initial compass bearing in degrees (0 = north, clockwise) from one { lng, lat } to another. */
export const bearingDeg = (from, to) => {
  const rad = Math.PI / 180;
  const p1 = from.lat * rad;
  const p2 = to.lat * rad;
  const dl = (to.lng - from.lng) * rad;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / rad + 360) % 360;
};

export const compassWord = (deg) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

/**
 * The nearest group of people: dots are grouped by their area (the same groups as the taste
 * labels), and the group whose centre is closest to `center` wins.
 * → { kind: 'people', count, place, center, km, bearing } | null
 */
export const nearestPeople = (people, center) => {
  const groups = new Map();
  for (const p of people || []) {
    if (!valid(p)) continue;
    const key = p.area || p.locality || 'ncr';
    let g = groups.get(key);
    if (!g) {
      g = { count: 0, lng: 0, lat: 0, places: new Map() };
      groups.set(key, g);
    }
    g.count += 1;
    g.lng += p.lng;
    g.lat += p.lat;
    if (p.locality) g.places.set(p.locality, (g.places.get(p.locality) || 0) + 1);
  }
  let best = null;
  for (const g of groups.values()) {
    const point = { lng: g.lng / g.count, lat: g.lat / g.count };
    const km = distanceKm(center, point);
    if (!best || km < best.km) best = { g, point, km };
  }
  if (!best) return null;
  const place =
    [...best.g.places.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ||
    'Delhi NCR';
  return {
    kind: 'people',
    count: best.g.count,
    place,
    center: best.point,
    km: best.km,
    bearing: bearingDeg(center, best.point),
  };
};

/**
 * The nearest plans: the closest event to `center`, plus every other event within `clusterKm` of
 * it (so "3 in Hauz Khas" frames all three).
 * → { kind: 'plans', count, place, center, km, bearing, bounds: [[w, s], [e, n]] } | null
 */
export const nearestPlans = (events, center, { clusterKm = 1.5 } = {}) => {
  const sorted = (events || [])
    .filter(valid)
    .map((e) => ({ e, km: distanceKm(center, e) }))
    .sort((a, b) => a.km - b.km);
  if (!sorted.length) return null;
  const first = sorted[0].e;
  const group = sorted.map(({ e }) => e).filter((e) => distanceKm(first, e) <= clusterKm);
  const lngs = group.map((e) => e.lng);
  const lats = group.map((e) => e.lat);
  return {
    kind: 'plans',
    count: group.length,
    place: first.area || first.venueName || '',
    center: { lng: first.lng, lat: first.lat },
    km: sorted[0].km,
    bearing: bearingDeg(center, first),
    bounds: [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
  };
};

/** The pill's words: { lead, what, far, aria }. */
export const recenterText = (target) => {
  const n = target.count;
  const far = kmText(target.km);
  const lead = target.kind === 'people' ? 'Quiet here' : 'No plans here';
  const what =
    target.kind === 'people'
      ? `${n} ${n === 1 ? 'dot' : 'dots'} in ${target.place}`
      : target.place
        ? `${n} in ${target.place}`
        : `${n} ${n === 1 ? 'plan' : 'plans'}`;
  const noun = target.kind === 'people' ? '' : target.place ? (n === 1 ? ' plan' : ' plans') : '';
  const whatSpoken =
    target.kind === 'plans' && target.place ? `${n}${noun} in ${target.place}` : what;
  return {
    lead,
    what,
    far,
    aria: `${lead}. Go to ${whatSpoken}, ${far} ${compassWord(target.bearing)}.`,
  };
};
