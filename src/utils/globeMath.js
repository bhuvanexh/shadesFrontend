// Camera altitude (react-globe.gl uses normalized units where altitude=2 is
// the default "fully zoomed out" view) → integer zoom level 0..5 that maps to
// the backend's ZOOM_TO_H3 table.
export const altitudeToZoom = (altitude) => {
  if (typeof altitude !== 'number' || !Number.isFinite(altitude)) return 0;
  if (altitude > 1.6) return 0;
  if (altitude > 1.0) return 1;
  if (altitude > 0.6) return 2;
  if (altitude > 0.35) return 3;
  if (altitude > 0.18) return 4;
  return 5;
};

// Half-angle (radians) of the camera's visible cap on a unit sphere given
// altitude. altitude ≈ camera distance from globe surface (radius=1 in
// react-globe.gl coordinates). Derived from the spherical horizon formula.
const visibleHalfAngleRad = (altitude) => {
  const camDist = 1 + Math.max(0.01, altitude);
  // Angle subtended by the horizon as seen from the camera.
  const cosH = Math.min(1, 1 / camDist);
  // Cap the visible cap radius (in radians) so it never exceeds π.
  return Math.min(Math.PI, Math.acos(cosH));
};

// Convert centre + altitude → loose bounding box [minLng, minLat, maxLng, maxLat].
// The bbox represents an axis-aligned box around the visible cap. At small
// altitudes it's tight; at large altitudes it widens to cover everything.
export const computeBbox = (lat, lng, altitude) => {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const halfRad = visibleHalfAngleRad(altitude);
  const halfDeg = (halfRad * 180) / Math.PI;

  if (halfDeg >= 80) {
    return [-180, -85, 180, 85];
  }

  // Latitude is straightforward.
  const minLat = Math.max(-85, lat - halfDeg);
  const maxLat = Math.min(85, lat + halfDeg);

  // Longitude scales with latitude (parallels shrink at the poles).
  const cosLat = Math.max(0.0001, Math.cos((lat * Math.PI) / 180));
  const lngHalf = Math.min(180, halfDeg / cosLat);

  let minLng = lng - lngHalf;
  let maxLng = lng + lngHalf;

  // Wrap-around guard — pick the wider of the two windows.
  if (maxLng - minLng >= 360) {
    minLng = -180;
    maxLng = 180;
  } else {
    if (minLng < -180) minLng += 360;
    if (maxLng > 180) maxLng -= 360;
    if (minLng > maxLng) {
      // Crossing the antimeridian — fall back to the full-globe bbox so the
      // backend doesn't have to special-case it.
      minLng = -180;
      maxLng = 180;
    }
  }

  return [minLng, minLat, maxLng, maxLat];
};
