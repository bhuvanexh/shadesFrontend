// On-device location snapping (spec §4.5, invariant §18 rule 1).
//
// A raw GPS fix or a search result's point is turned into an H3 resolution-7 cell (~1 km)
// HERE, in the browser. Only the cell id is ever sent to the server. Never pass the raw point
// to any API call.
//
// h3-js (~85 kB gzipped) is loaded only when someone actually picks a location.
import { NCR_RING } from '../map/config';

export const PERSON_RESOLUTION = 7;

let h3Promise = null;
const loadH3 = () => {
  h3Promise ||= import('h3-js');
  return h3Promise;
};

/** Ray casting on a closed [lng, lat] ring. Same as the server's check. */
export const pointInRing = (lng, lat, ring = NCR_RING) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const crosses = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
};

/**
 * { lng, lat } → { h3Cell, insideNcr }. The NCR check uses the cell centre, like the server,
 * so the client never promises something the server will refuse.
 */
export const snapToCell = async ({ lng, lat }) => {
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) throw new Error('Invalid point');
  const { latLngToCell, cellToLatLng } = await loadH3();
  const h3Cell = latLngToCell(lat, lng, PERSON_RESOLUTION);
  const [centreLat, centreLng] = cellToLatLng(h3Cell);
  return { h3Cell, insideNcr: pointInRing(centreLng, centreLat) };
};
