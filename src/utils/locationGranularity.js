// Given a stored locationLabel + granularity (and optional GeoJSON Point),
// return what the UI should show. The backend already strips exact coordinates
// for non-self / non-connection viewers, so we only need to format what we got.

const granularityPriority = {
  country: 1,
  state: 2,
  city: 3,
  locality: 4,
  exact: 5,
};

export const formatLocationLabel = ({ locationLabel, granularity, location }) => {
  if (!locationLabel) return '';
  const parts = locationLabel.split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return locationLabel;

  // Nominatim returns most-specific → least-specific. Cap how much we show
  // based on the user's granularity.
  const cap = {
    country: 1,
    state: 2,
    city: 3,
    locality: 4,
    exact: 5,
  }[granularity] ?? parts.length;

  const tail = parts.slice(-cap);
  return tail.join(', ');
};

export const isAtLeastGranularity = (current, threshold) =>
  (granularityPriority[current] || 0) >= (granularityPriority[threshold] || 0);

export const coordsToString = (location) => {
  if (!location?.coordinates) return '';
  const [lng, lat] = location.coordinates;
  if (typeof lat !== 'number' || typeof lng !== 'number') return '';
  return `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
};
