// Coordinates pasted from Google Maps (Phase 35): right-click a place and click the numbers, and you
// get "28.5245, 77.2066", latitude first. Pure.

// Delhi NCR, loosely: only used to spot a swapped pair. The server decides what is inside the region.
const looksLikeLat = (n) => n >= 27 && n <= 30;
const looksLikeLng = (n) => n >= 76 && n <= 79;

const NUMBER = /-?\d{1,3}(?:\.\d+)?/g;

/**
 * "28.5245, 77.2066" → { lat, lng, swapped }, or { error }.
 * Accepts commas, spaces, brackets, a degree sign and N/E letters. A pair that is clearly
 * longitude, latitude (77.2, 28.5) is flipped and reported with swapped: true.
 */
export const parseCoordinates = (text) => {
  const raw = String(text ?? '').trim();
  if (!raw) return { error: 'Paste the coordinates, like 28.5245, 77.2066' };
  if (/[a-df-mo-vx-z]/i.test(raw.replace(/[NEWS]/gi, '')))
    return { error: 'That doesn’t look like coordinates. Use two numbers, like 28.5245, 77.2066' };
  const south = /\d\s*°?\s*S\b/i.test(raw);
  const west = /\d\s*°?\s*W\b/i.test(raw);
  const nums = raw.match(NUMBER) || [];
  if (nums.length !== 2)
    return { error: 'Use exactly two numbers: latitude, then longitude (28.5245, 77.2066)' };
  let [lat, lng] = nums.map(Number);
  if (south) lat = -Math.abs(lat);
  if (west) lng = -Math.abs(lng);
  let swapped = false;
  if (!(looksLikeLat(lat) && looksLikeLng(lng)) && looksLikeLng(lat) && looksLikeLat(lng)) {
    [lat, lng] = [lng, lat];
    swapped = true;
  }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return { error: 'Those numbers are out of range: latitude, then longitude' };
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)), swapped };
};

/** A Google Maps link to check a spot by eye. */
export const mapsUrl = ({ lat, lng }) => `https://www.google.com/maps?q=${lat},${lng}`;
