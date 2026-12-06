// People mode GPU layers (spec §7.2, §17): every person is a circle drawn by Mapbox, usernames
// are Mapbox symbols with built-in collision. Nothing here is DOM.
import { ACCENTS } from '../../theme/noir';
import { MAP_FONT, emptyFeatureCollection } from '../style/overlays';
import { PEOPLE } from './config';

export const PEOPLE_IDS = {
  source: 'people',
  glow: 'people-glow',
  dots: 'people-dots',
  names: 'people-names',
  hit: 'people-hit',
  faces: 'people-faces',
  twinkleSource: 'people-twinkle',
  twinkle: 'people-twinkle',
};

/** Layers a tap or hover on a person can land on: the dot, its face, its hit area, the username. */
export const PERSON_LAYERS = [PEOPLE_IDS.dots, PEOPLE_IDS.faces, PEOPLE_IDS.hit, PEOPLE_IDS.names];

const { tier1Max, tier3Min, faceMin, maxZoom } = PEOPLE;
const zoomed = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
const colour = ['case', ['get', 'self'], ACCENTS.live, ACCENTS.people];

export const addPeopleLayers = (map, p) => {
  if (map.getSource(PEOPLE_IDS.source)) return;
  map.addSource(PEOPLE_IDS.source, { type: 'geojson', data: emptyFeatureCollection });

  // A soft neon halo around each dot in the dot cloud and close up.
  map.addLayer({
    id: PEOPLE_IDS.glow,
    type: 'circle',
    source: PEOPLE_IDS.source,
    // Not drawn at tier 1: 2,000 blurred circles over the whole city halved the frame rate in
    // software GL. The taste labels carry tier 1.
    minzoom: tier1Max - 0.5,
    paint: {
      'circle-color': colour,
      'circle-radius': zoomed(tier1Max - 0.5, 5, tier1Max, 8, tier3Min, 13, PEOPLE.maxZoom, 18),
      'circle-blur': 1,
      'circle-opacity': zoomed(tier1Max - 0.5, 0, tier1Max, 0.5),
      'circle-pitch-alignment': 'map',
    },
  });
  map.addLayer({
    id: PEOPLE_IDS.dots,
    type: 'circle',
    source: PEOPLE_IDS.source,
    layout: { 'circle-sort-key': ['case', ['get', 'self'], 1, 0] },
    paint: {
      'circle-color': colour,
      // Bigger and brighter than the first cut (Phase 19): about 1.5x the radius, more opacity zoomed out.
      'circle-radius': zoomed(8, 1.8, tier1Max, 3.8, tier3Min, 6.5, PEOPLE.maxZoom, 9),
      'circle-opacity': zoomed(8, 0.55, tier1Max - 0.4, 0.65, tier1Max, 1),
      // Founding dots get a faint amber ring; your own dot a white one.
      // (Mapbox needs the zoom interpolation outermost, with the per-feature case inside.)
      'circle-stroke-width': zoomed(
        tier1Max,
        ['case', ['get', 'self'], 1, ['get', 'founding'], 0.6, 0],
        tier3Min,
        ['case', ['get', 'self'], 2, ['get', 'founding'], 1.4, 0],
      ),
      'circle-stroke-color': ['case', ['get', 'self'], '#ffffff', ACCENTS.events],
      'circle-stroke-opacity': zoomed(tier1Max - 0.4, 0, tier1Max, 0.85),
      'circle-pitch-alignment': 'map',
    },
  });
  // An invisible, wider circle under each dot so hover and taps don't need precise aim
  // (about 3× the dot's radius). Transparent circles are still hit-tested by Mapbox.
  map.addLayer({
    id: PEOPLE_IDS.hit,
    type: 'circle',
    source: PEOPLE_IDS.source,
    paint: {
      'circle-color': '#000',
      'circle-opacity': 0,
      'circle-radius': zoomed(8, 6, tier1Max, 9, faceMin, 14, tier3Min, 20, maxZoom, 24),
      'circle-pitch-alignment': 'map',
    },
  });
  // Faces (Phase 38a): from faceMin each dot becomes the person's avatar in a ring of their
  // shade's colour (images from faces.js). The dot stays underneath, so a face that hasn't
  // loaded is still a dot. Billboarded (always upright), drawn on the GPU.
  map.addLayer({
    id: PEOPLE_IDS.faces,
    type: 'symbol',
    source: PEOPLE_IDS.source,
    minzoom: faceMin - 0.3,
    layout: {
      'icon-image': ['concat', 'face-', ['get', 'avatarId'], '-', ['get', 'ring']],
      // 48 px images: about 26 px at faceMin, 38 close up, 46 at the closest.
      'icon-size': zoomed(faceMin - 0.3, 0.35, faceMin, 0.55, tier3Min, 0.8, maxZoom, 0.95),
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      // Your own face is drawn last, on top of anyone next to you.
      'symbol-sort-key': ['case', ['get', 'self'], 1, 0],
      'symbol-z-order': 'source',
    },
    paint: {
      'icon-opacity': zoomed(faceMin - 0.3, 0, faceMin + 0.1, 1),
    },
  });
  // Tier 2: usernames, placed by priority with collision (lower sort key = placed first).
  map.addLayer({
    id: PEOPLE_IDS.names,
    type: 'symbol',
    source: PEOPLE_IDS.source,
    minzoom: tier1Max - 0.3,
    layout: {
      'text-field': ['get', 'username'],
      'text-font': MAP_FONT,
      'text-size': zoomed(tier1Max, 10, tier3Min, 12),
      // Below the dot (Phase 19 dots are bigger), then below the face once faces show (38a).
      'text-offset': zoomed(
        faceMin - 0.3,
        ['literal', [0, 1.15]],
        faceMin + 0.2,
        ['literal', [0, 1.45]],
        tier3Min,
        ['literal', [0, 1.75]],
        maxZoom,
        ['literal', [0, 2.1]],
      ),
      'text-anchor': 'top',
      'text-padding': 3,
      'symbol-sort-key': ['get', 'priority'],
      'text-optional': true,
    },
    paint: {
      'text-color': ['case', ['get', 'self'], ACCENTS.live, p.label],
      'text-halo-color': p.labelHalo,
      'text-halo-width': 1.2,
      'text-opacity': zoomed(tier1Max - 0.3, 0, tier1Max + 0.2, 0.9),
    },
  });
};

/**
 * The twinkle (Phase 38a): a tiny source holding the few people lit at a time; the layer's
 * opacity is faded in and out with paint transitions (GPU-interpolated, no per-frame work).
 */
export const addTwinkleLayer = (map) => {
  if (map.getSource(PEOPLE_IDS.twinkleSource)) return;
  map.addSource(PEOPLE_IDS.twinkleSource, { type: 'geojson', data: emptyFeatureCollection });
  map.addLayer(
    {
      id: PEOPLE_IDS.twinkle,
      type: 'circle',
      source: PEOPLE_IDS.twinkleSource,
      minzoom: 8.5,
      paint: {
        'circle-color': ['get', 'colour'],
        'circle-radius': zoomed(8.5, 9, tier1Max, 16, tier3Min, 24, maxZoom, 30),
        'circle-blur': 0.9,
        'circle-opacity': 0,
        'circle-opacity-transition': { duration: 900, delay: 0 },
        'circle-pitch-alignment': 'map',
      },
    },
    PEOPLE_IDS.dots, // under the dots and faces
  );
};

/** Lighting change: repaint in place. */
export const paintPeople = (map, p) => {
  if (!map.getLayer(PEOPLE_IDS.names)) return;
  map.setPaintProperty(PEOPLE_IDS.names, 'text-color', [
    'case',
    ['get', 'self'],
    ACCENTS.live,
    p.label,
  ]);
  map.setPaintProperty(PEOPLE_IDS.names, 'text-halo-color', p.labelHalo);
};

/** Usernames that already have a tier-3 pill are not drawn twice. */
// Only touch the filter when the set changes: setFilter re-renders the map, which fires 'idle',
// which re-syncs the pills; an unconditional call would loop forever.
const lastHidden = new WeakMap();
export const hideNamesFor = (map, ids) => {
  if (!map.getLayer(PEOPLE_IDS.names)) return;
  const key = [...ids].sort().join(',');
  if (lastHidden.get(map) === key) return;
  lastHidden.set(map, key);
  map.setFilter(
    PEOPLE_IDS.names,
    ids.length ? ['!', ['in', ['get', 'id'], ['literal', ids]]] : null,
  );
};
