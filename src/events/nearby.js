// Events near you (Phase 11). Pure; unit-tested. The location never leaves the device: these run
// on the events already loaded for the map.

const R = 6371;
const rad = (v) => (v * Math.PI) / 180;

/** Great-circle distance in km between { lng, lat } and [lng, lat]. */
export const kmTo = (origin, [lng, lat] = []) => {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return Infinity;
  const h =
    Math.sin(rad(lat - origin.lat) / 2) ** 2 +
    Math.cos(rad(origin.lat)) * Math.cos(rad(lat)) * Math.sin(rad(lng - origin.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Events with `km`, nearest first. */
export const byDistance = (events, origin) =>
  events
    .map((e) => ({ ...e, km: kmTo(origin, e.location?.coordinates) }))
    .filter((e) => Number.isFinite(e.km))
    .sort((a, b) => a.km - b.km || new Date(a.startsAt) - new Date(b.startsAt));

/** "450 m", "2.4 km", "18 km". */
export const kmText = (km) => {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
};

export const NEAR_KM = 25;
export const FRAME_EVENTS = 2;

/**
 * Where to point the camera for "Near me": you plus the nearest one or two events (within
 * NEAR_KM if any are; otherwise the single nearest, so there's always something to see).
 * → { bounds: [[w, s], [e, n]] | null, nearest: [...] } — bounds null means "just centre on you".
 */
export const nearMeFrame = (events, origin, { count = FRAME_EVENTS, nearKm = NEAR_KM } = {}) => {
  const sorted = byDistance(events, origin);
  const close = sorted.filter((e) => e.km <= nearKm);
  const nearest = (close.length ? close : sorted).slice(0, close.length ? count : 1);
  if (!nearest.length) return { bounds: null, nearest: [] };
  const lngs = [origin.lng, ...nearest.map((e) => e.location.coordinates[0])];
  const lats = [origin.lat, ...nearest.map((e) => e.location.coordinates[1])];
  return {
    bounds: [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ],
    nearest,
  };
};
