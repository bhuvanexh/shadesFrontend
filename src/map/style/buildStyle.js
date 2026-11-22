// Custom minimal map style, built in code from one vector source.
//
// Why not a hosted Mapbox style: the aesthetic here is minimal by SUBTRACTION —
// only land, water, parks, main roads and soft buildings. Starting from a hosted
// style would mean hiding dozens of layers we do not want (POIs, road labels,
// transit, place labels) and fighting updates to them.
//
// ⚠️  LAYER IDS ARE AN API. style/paint.js addresses these layers by name to apply
// a theme. Renaming one silently stops it being themed — setPaintProperty on a
// missing layer is a deliberate no-op, so there is no error to catch.

export const LAYER_IDS = {
  land: 'land',
  park: 'park',
  water: 'water',
  river: 'river',
  border: 'border',
  roadMinor: 'road-minor',
  roadMajor: 'road-major',
  roadGlow: 'road-glow',
  buildings: 'buildings',
};

export const buildStyle = (p) => ({
  version: 8,
  glyphs: 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf',
  sources: {
    base: { type: 'vector', url: 'mapbox://mapbox.mapbox-streets-v8' },
  },
  layers: [
    {
      id: LAYER_IDS.land,
      type: 'background',
      paint: { 'background-color': p.land },
    },
    {
      id: LAYER_IDS.park,
      type: 'fill',
      source: 'base',
      'source-layer': 'landuse',
      filter: ['match', ['get', 'class'], ['park', 'grass', 'pitch', 'wood', 'scrub'], true, false],
      paint: { 'fill-color': p.park, 'fill-opacity': 0.9 },
    },
    {
      id: LAYER_IDS.water,
      type: 'fill',
      source: 'base',
      'source-layer': 'water',
      paint: { 'fill-color': p.water },
    },
    {
      id: LAYER_IDS.river,
      type: 'line',
      source: 'base',
      'source-layer': 'waterway',
      minzoom: 8,
      paint: {
        'line-color': p.water,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 6],
      },
    },
    {
      id: LAYER_IDS.border,
      type: 'line',
      source: 'base',
      'source-layer': 'admin',
      maxzoom: 7,
      filter: ['==', ['get', 'admin_level'], 0],
      paint: {
        'line-color': p.border,
        'line-width': 1,
        'line-dasharray': [2, 2],
        'line-opacity': 0.7,
      },
    },
    {
      id: LAYER_IDS.roadMinor,
      type: 'line',
      source: 'base',
      'source-layer': 'road',
      minzoom: 12,
      filter: ['match', ['get', 'class'], ['secondary', 'tertiary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': p.roadMinor,
        'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 16, 6],
        'line-opacity': 0.8,
      },
    },
    {
      id: LAYER_IDS.roadGlow,
      type: 'line',
      source: 'base',
      'source-layer': 'road',
      minzoom: 8,
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': p.road,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 3, 12, 8, 16, 22],
        'line-blur': ['interpolate', ['linear'], ['zoom'], 8, 3, 16, 14],
        'line-opacity': 0,
      },
    },
    {
      id: LAYER_IDS.roadMajor,
      type: 'line',
      source: 'base',
      'source-layer': 'road',
      minzoom: 8,
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': p.road,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.6, 12, 2.2, 16, 9],
        'line-opacity': 0.9,
      },
    },
    {
      id: LAYER_IDS.buildings,
      type: 'fill-extrusion',
      source: 'base',
      'source-layer': 'building',
      minzoom: 13.5,
      filter: ['==', ['get', 'extrude'], 'true'],
      paint: {
        'fill-extrusion-color': p.building,
        // Flatten real heights a little — full height at this pitch reads as a wall
        // of towers rather than a city you can see over.
        'fill-extrusion-height': ['*', ['coalesce', ['get', 'height'], 8], 0.7],
        'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 14.5, 0.9],
      },
    },
  ],
});

export default buildStyle;
