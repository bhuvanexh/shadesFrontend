// Globe-level city pins (spec §2.3 v2, §7 v3): Delhi NCR is live, other cities are "soon".
// Drawn as a Mapbox circle + symbol layer (map/style/overlays.js); Mapbox glyph fonts have no
// emoji, so the pin is a glowing dot.

export const CITIES = [
  { name: 'Delhi NCR', lng: 77.21, lat: 28.61, live: true },
  { name: 'Mumbai', lng: 72.88, lat: 19.08 },
  { name: 'Bengaluru', lng: 77.59, lat: 12.97 },
  { name: 'Kolkata', lng: 88.36, lat: 22.57 },
  { name: 'Dubai', lng: 55.27, lat: 25.2 },
  { name: 'London', lng: -0.12, lat: 51.5 },
  { name: 'New York', lng: -74, lat: 40.71 },
  { name: 'Singapore', lng: 103.82, lat: 1.35 },
  { name: 'Tokyo', lng: 139.69, lat: 35.69 },
  { name: 'Berlin', lng: 13.4, lat: 52.52 },
];

/** Zoomed into another city this far, its label adds "soon"; on the zoomed-out globe it's just the name. */
export const SOON_ZOOM = 3.5;
/** Other cities' pins stay up to this zoom, so the "soon" label is there once you've zoomed in. */
export const SOON_MAX_ZOOM = 9;

export const citiesGeoJSON = () => ({
  type: 'FeatureCollection',
  features: CITIES.map((city) => ({
    type: 'Feature',
    properties: {
      name: city.live ? `${city.name} · live` : city.name,
      nameSoon: city.live ? `${city.name} · live` : `${city.name} · soon`,
      live: Boolean(city.live),
    },
    geometry: { type: 'Point', coordinates: [city.lng, city.lat] },
  })),
});
