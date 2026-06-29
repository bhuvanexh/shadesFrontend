// Provenance + regeneration script for the static place-label assets used by the
// globe's LOD label layer (FRONTEND_ARCHITECTURE.md §7).
//
// Source: Natural Earth 1:50m cultural vectors (public domain), via the
// nvkelso/natural-earth-vector GeoJSON mirror.
//   - ne_50m_admin_1_states_provinces  → states.ne50m.json
//   - ne_50m_populated_places          → cities.ne50m.json
//
// We deliberately DO NOT ship the raw GeoJSON (≈5.6 MB of polygon geometry we
// don't need). The label layer only needs a name, a centroid, and a rank, so
// this script precomputes slim records:
//   state: { name, lat, lng, rank }          rank = scalerank
//   city : { name, lat, lng, rank, lrank }   rank = SCALERANK, lrank = LABELRANK
// Lower rank = more important (shown first, capped at render time).
//
// Run:  node scripts/generateGeoLabels.mjs
// Requires network access (fetches from raw.githubusercontent.com).

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { geoCentroid } from 'd3-geo';

const BASE =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const SOURCES = {
  states: `${BASE}/ne_50m_admin_1_states_provinces.geojson`,
  cities: `${BASE}/ne_50m_populated_places.geojson`,
};

const here = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(here, '../src/assets/geo');

const finite = (n) => typeof n === 'number' && Number.isFinite(n);
const round = (n) => Math.round(n * 1000) / 1000; // ~100m precision, plenty for labels

const fetchJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed ${res.status} for ${url}`);
  return res.json();
};

const buildStates = (geojson) => {
  const out = [];
  for (const f of geojson.features) {
    const p = f.properties || {};
    const name = p.name || p.name_en;
    if (!name) continue;
    let lng;
    let lat;
    try {
      [lng, lat] = geoCentroid(f);
    } catch {
      continue;
    }
    if (!finite(lng) || !finite(lat)) continue;
    out.push({
      name,
      lat: round(lat),
      lng: round(lng),
      rank: finite(p.scalerank) ? p.scalerank : 10,
    });
  }
  out.sort((a, b) => a.rank - b.rank);
  return out;
};

const buildCities = (geojson) => {
  const out = [];
  for (const f of geojson.features) {
    const p = f.properties || {};
    const name = p.NAME || p.NAMEASCII;
    const coords = f.geometry?.coordinates;
    if (!name || !Array.isArray(coords)) continue;
    const [lng, lat] = coords;
    if (!finite(lng) || !finite(lat)) continue;
    out.push({
      name,
      lat: round(lat),
      lng: round(lng),
      rank: finite(p.SCALERANK) ? p.SCALERANK : 10,
      lrank: finite(p.LABELRANK) ? p.LABELRANK : 10,
    });
  }
  out.sort((a, b) => a.rank - b.rank || a.lrank - b.lrank);
  return out;
};

const main = async () => {
  mkdirSync(OUT_DIR, { recursive: true });

  const [statesRaw, citiesRaw] = await Promise.all([
    fetchJson(SOURCES.states),
    fetchJson(SOURCES.cities),
  ]);

  const states = buildStates(statesRaw);
  const cities = buildCities(citiesRaw);

  writeFileSync(resolve(OUT_DIR, 'states.ne50m.json'), JSON.stringify(states));
  writeFileSync(resolve(OUT_DIR, 'cities.ne50m.json'), JSON.stringify(cities));

  console.log(`states.ne50m.json  ${states.length} records`);
  console.log(`cities.ne50m.json  ${cities.length} records`);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
