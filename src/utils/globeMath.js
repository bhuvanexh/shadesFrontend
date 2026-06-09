// react-globe.gl camera altitude ranges roughly 0.1 (close) to 4 (far).
// Mapped to the six integer zoom levels the backend's ZOOM_TO_H3 table uses.
//
// Tuned so the LIBRARY DEFAULT altitude (~2.5) lands inside zoom 0 — at higher
// resolutions, the bbox-span × cell-area product blows past the backend's
// MAX_CELLS guard and the user sees an empty globe. With these thresholds:
//
//   altitude 2.5 → zoom 0 (res 1, cellArea 32) → ~600 cells worldwide
//   altitude 1.0 → zoom 1 (res 3, cellArea 0.8) → ~5K cells
//
// All values stay well inside the 50K cap.
export const altitudeToZoom = (altitude) => {
  if (typeof altitude !== 'number' || !Number.isFinite(altitude)) return 0;
  if (altitude > 1.8) return 0;   // globe view (covers the default 2.5)
  if (altitude > 1.0) return 1;   // continent
  if (altitude > 0.5) return 2;   // large country
  if (altitude > 0.25) return 3;  // country / state
  if (altitude > 0.12) return 4;  // city
  return 5;                       // locality
};

// Altitude value of each band boundary, indexed so ZOOM_BOUNDARIES[z] is the
// altitude separating zoom z (above it) from zoom z+1 (below it). Must stay in
// lock-step with the thresholds in altitudeToZoom above.
const ZOOM_BOUNDARIES = [1.8, 1.0, 0.5, 0.25, 0.12];

// Fractional dead-band around each boundary (±8%). A boundary at altitude b
// only flips DOWN a level once altitude drops below b·(1−frac), and only flips
// back UP once altitude rises above b·(1+frac). Between those, the zoom holds.
const ZOOM_HYSTERESIS_FRAC = 0.08;

// Hysteretic wrapper around altitudeToZoom. The raw mapping flips the zoom
// integer the instant altitude crosses a boundary — so a tiny camera wobble
// near a boundary (or auto-rotate jitter) flips zoom back and forth, and each
// flip recomputes the whole H3 cluster set, producing the country<->state
// flicker. This adds a dead-band: minor wobble near a boundary keeps the
// current zoom; only a decisive move past the band changes it. Larger jumps
// (fast multi-level zoom) still pass straight through, since altitude lands
// well clear of the adjacent boundary's band.
export const altitudeToZoomHysteretic = (altitude, prevZoom) => {
  const raw = altitudeToZoom(altitude);
  if (typeof prevZoom !== 'number' || raw === prevZoom) return raw;

  if (raw > prevZoom) {
    // Zooming in (altitude falling) across the boundary just below prevZoom.
    const b = ZOOM_BOUNDARIES[prevZoom];
    return altitude < b * (1 - ZOOM_HYSTERESIS_FRAC) ? raw : prevZoom;
  }

  // Zooming out (altitude rising) across the boundary just above prevZoom.
  const b = ZOOM_BOUNDARIES[prevZoom - 1];
  return altitude > b * (1 + ZOOM_HYSTERESIS_FRAC) ? raw : prevZoom;
};

// Per-zoom cap on the bbox half-span. Each resolution has an absolute ceiling
// derived from the backend's MAX_CELLS = 50K cap divided by the cell area at
// that resolution (then square-rooted to get a side length). Without this
// cap, at zoom 5 we would query a ~7° bbox at H3 resolution 9, emitting ~6.7M
// cells — far over the cap — and the backend would return [] (dot disappears).
const MAX_HALF_DEG_BY_ZOOM = [
  90,    // zoom 0  (res 1, cellArea 32)        — global view fits
  30,    // zoom 1  (res 3, cellArea 0.8)
  10,    // zoom 2  (res 4, cellArea 0.12)
  3,     // zoom 3  (res 5, cellArea 0.018)
  0.5,   // zoom 4  (res 7, cellArea 0.00038)
  0.3,   // zoom 5  (res 9, cellArea 7.7e-6)    — locality
];

// Approximate visible bbox span in degrees, centred on (lat, lng).
//   visibleDegrees ≈ altitude × 60, then clamped by the zoom-specific cap.
// Latitude is straightforward; longitude is widened by 1/cos(lat) so the box
// covers the same on-screen area near the poles.
export const computeBbox = (lat, lng, altitude, zoom = 0) => {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (typeof altitude !== 'number' || !Number.isFinite(altitude)) return null;

  const altitudeHalf = (altitude * 60) / 2;
  const zoomCap = MAX_HALF_DEG_BY_ZOOM[zoom] ?? 90;
  const halfDeg = Math.min(altitudeHalf, zoomCap);

  if (halfDeg >= 90) {
    return [-180, -85, 180, 85];
  }

  const minLat = Math.max(-85, lat - halfDeg);
  const maxLat = Math.min(85, lat + halfDeg);

  const cosLat = Math.max(0.0001, Math.cos((lat * Math.PI) / 180));
  const lngHalf = Math.min(180, halfDeg / cosLat);

  let minLng = lng - lngHalf;
  let maxLng = lng + lngHalf;

  if (maxLng - minLng >= 360) {
    minLng = -180;
    maxLng = 180;
  } else if (minLng < -180 || maxLng > 180) {
    // Crossing the antimeridian — backend treats the full strip rather than
    // a split bbox so we fall back to the global longitude range.
    minLng = -180;
    maxLng = 180;
  }

  return [minLng, minLat, maxLng, maxLat];
};
