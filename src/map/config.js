// Camera presets, the NCR boundary, and zoom thresholds.
// Values ported from docs/prototype/ncr-map-prototype.html.

/** Default view: Delhi NCR, tilted, slightly rotated. PRODUCT.md §4.1. */
export const DELHI = { center: [77.17, 28.585], zoom: 10.6, pitch: 55, bearing: -10 };

/** One step out from Delhi NCR: northern India around it. The globe button's first stop. */
export const REGION = { center: [77.2, 26.0], zoom: 4.6, pitch: 0, bearing: 0 };

/** Zoomed-out globe view, used for the first-visit intro and the globe button's last stop. */
export const WORLD = { center: [72, 22], zoom: 1.5, pitch: 0, bearing: 0 };

/**
 * NCR boundary ring. Used for two things: the hole in the veil polygon, and the
 * dotted accent line along the edge.
 *
 * NOTE: this is a rough 14-point hull, good enough to dim "not NCR" and to draw an
 * edge. It is NOT an administrative boundary and should not be used to validate
 * whether an event is inside NCR — see ROADMAP.md open question #3.
 */
export const NCR_RING = [
  [76.84, 28.88],
  [77.05, 28.93],
  [77.22, 28.89],
  [77.4, 28.82],
  [77.52, 28.72],
  [77.56, 28.58],
  [77.49, 28.42],
  [77.36, 28.33],
  [77.2, 28.3],
  [77.02, 28.33],
  [76.9, 28.4],
  [76.82, 28.52],
  [76.8, 28.7],
  [76.84, 28.88],
];

/** Zoom thresholds that drive overlay visibility. */
export const ZOOM = {
  majorPlacesMin: 10.5, // names of the busiest places show as soon as the dot cloud does
  placesMin: 10.9, // the other locality names fade in
  placesMax: 15.5, // …and out again once streets carry the context
  citiesMax: 4.2, // globe-level city pins hide above this
  zoomedOut: 6, // below this, the dots and the "quiet here" pill give way
  regionMax: 7, // below this the camera has left the NCR close-up (globe button: step one)
  worldMax: 3, // below this it shows the whole globe (globe button: step two)
};

/** Where the camera is, for the globe button: 'ncr' (close-up), 'region' or 'world'. Pure. */
export const zoomLevelOf = (zoom) =>
  zoom < ZOOM.worldMax ? 'world' : zoom < ZOOM.regionMax ? 'region' : 'ncr';

/** Flight durations, ms. */
export const FLY = {
  toDelhi: 4200,
  toRegion: 2400,
  toWorld: 3200,
  intro: 6000,
};

// The intro's "seen" key lives in src/intro/introConfig.js (spec §16).

/** Clustering config for the events source. */
export const CLUSTER = { radius: 55, maxZoom: 13 };
