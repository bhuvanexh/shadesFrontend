import { geoCentroid, geoArea } from 'd3-geo';
import { countriesFeatures } from './geoData';
import statesData from '../assets/geo/states.ne50m.json';
import citiesData from '../assets/geo/cities.ne50m.json';

// Level-of-detail geographic labels for the globe's native labels layer.
// As the camera zooms in, the label SET is swapped per band (country → state →
// city); react-globe.gl's labelsTransitionDuration cross-fades the swap. Three
// static sources, no API:
//   - countries: centroids derived from countries-110m.json via geoCentroid
//   - states:    src/assets/geo/states.ne50m.json   (Natural Earth 50m admin_1)
//   - cities:    src/assets/geo/cities.ne50m.json    (Natural Earth 50m places)
// See FRONTEND_ARCHITECTURE.md §7 and scripts/generateGeoLabels.mjs for the
// asset provenance.

// Max labels rendered at once — protects perf and avoids clutter. When a band
// yields more candidates than this, the LEAST important survive last: countries
// are ranked by area (biggest first), states/cities by Natural Earth rank
// (lower number = more prominent).
const LABEL_CAP = 90;

// d3.geoCentroid lands in the ocean or a distant territory for countries that
// span the antimeridian or hold far-flung territories. Override those few so
// the label sits over the mainland. Keyed by ISO 3166-1 numeric (zero-padded).
const CENTROID_OVERRIDES = {
  '124': { lat: 56, lng: -96 }, // Canada — centroid falls in Quebec otherwise
  '840': { lat: 39, lng: -97 }, // USA — centroid near Kansas
  '643': { lat: 62, lng: 96 }, // Russia — spans antimeridian
  '036': { lat: -26, lng: 134 }, // Australia
  '360': { lat: -2, lng: 118 }, // Indonesia — centroid in ocean
  '076': { lat: -13, lng: -52 }, // Brazil
  '156': { lat: 36, lng: 104 }, // China
  '356': { lat: 23, lng: 79 }, // India
  '826': { lat: 54, lng: -2 }, // UK
  '250': { lat: 46, lng: 2 }, // France — without overseas territories
};

const finite2 = (a, b) => Number.isFinite(a) && Number.isFinite(b);

// ── Country labels (computed once at module load) ─────────────────────────────
// Name straight from the 110m feature properties; centroid from geoCentroid
// (with the overrides above). Ranked by polygon area so the largest, most
// recognisable countries survive the cap first.
const COUNTRY_LABELS = (() => {
  const items = [];
  for (const f of countriesFeatures) {
    const name = f.properties?.name;
    if (!name) continue;

    const id = String(f.id ?? '').padStart(3, '0');
    const override = CENTROID_OVERRIDES[id];
    let lat;
    let lng;
    if (override) {
      ({ lat, lng } = override);
    } else {
      try {
        [lng, lat] = geoCentroid(f);
      } catch {
        continue;
      }
    }
    if (!finite2(lat, lng)) continue;

    let area = 0;
    try {
      area = geoArea(f); // steradians; relative size is all we need
    } catch {
      area = 0;
    }
    items.push({ kind: 'country', name, lat, lng, area });
  }

  items.sort((a, b) => b.area - a.area); // biggest first
  return items.map((it, i) => ({
    kind: 'country',
    name: it.name,
    lat: it.lat,
    lng: it.lng,
    rank: i,
  }));
})();

const STATE_LABELS = statesData.map((s) => ({
  kind: 'state',
  name: s.name,
  lat: s.lat,
  lng: s.lng,
  rank: s.rank,
}));

const CITY_LABELS = citiesData.map((c) => ({
  kind: 'city',
  name: c.name,
  lat: c.lat,
  lng: c.lng,
  rank: c.rank,
}));

// ── LOD bands ─────────────────────────────────────────────────────────────────
// Each band lists label sources in PRIORITY order (earlier kept first when the
// combined set exceeds LABEL_CAP). `take` caps a source; `maxRank` keeps only
// items at or below a Natural Earth rank. Per-band totals are kept at/under the
// cap so the composition is deterministic.
//
//   zoom 0-1 : countries
//   zoom 2   : major states + top cities + a few countries (fading context)
//   zoom 3   : states + mid cities
//   zoom 4-5 : cities (+ light state context at 4); localities appear at 5
const BANDS = {
  0: [{ src: COUNTRY_LABELS, take: 60 }],
  1: [{ src: COUNTRY_LABELS, take: 90 }],
  2: [
    { src: STATE_LABELS, take: 36 },
    { src: COUNTRY_LABELS, take: 14 }, // fading context
    { src: CITY_LABELS, maxRank: 1, take: 40 },
  ],
  3: [
    { src: STATE_LABELS, take: 50 },
    { src: CITY_LABELS, maxRank: 2, take: 40 },
  ],
  4: [
    { src: CITY_LABELS, maxRank: 4, take: 70 },
    { src: STATE_LABELS, take: 20 }, // light context
  ],
  5: [{ src: CITY_LABELS, maxRank: 7, take: 90 }],
};

const clampZoom = (z) => {
  const n = Number(z);
  if (!Number.isFinite(n)) return 0;
  return Math.min(5, Math.max(0, Math.round(n)));
};

/**
 * Build the LOD label set for the given zoom band.
 * @param {number} zoom 0–5
 * @returns {{ kind: 'country'|'state'|'city', name: string, lat: number, lng: number, rank: number }[]}
 */
export const buildPlaceLabels = (zoom = 0) => {
  const band = BANDS[clampZoom(zoom)] || BANDS[0];
  const out = [];
  for (const part of band) {
    let items = part.src;
    if (part.maxRank !== undefined) items = items.filter((it) => it.rank <= part.maxRank);
    if (part.take !== undefined) items = items.slice(0, part.take);
    for (const it of items) {
      out.push(it);
      if (out.length >= LABEL_CAP) return out;
    }
  }
  return out;
};
