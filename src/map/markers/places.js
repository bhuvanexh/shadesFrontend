// Curated NCR locality names: the names people actually use, not every ward. Drawn by Mapbox as
// a symbol layer (map/style/overlays.js), not as DOM markers, so they cost nothing against the
// 25-DOM-node budget (spec §17) and get Mapbox's label collision for free.
// The backend keeps the same list for naming people's areas (backend/src/constants/ncr.js).

export const PLACES = [
  ['Delhi', 77.21, 28.61],
  ['Connaught Place', 77.2167, 28.6315],
  ['Hauz Khas', 77.1943, 28.5535],
  ['Khan Market', 77.2273, 28.6003],
  ['Lodhi', 77.2197, 28.5859],
  ['Saket', 77.2066, 28.5245],
  ['Mehrauli', 77.1855, 28.5183],
  ['Chandni Chowk', 77.2303, 28.6506],
  ['Majnu ka Tilla', 77.227, 28.7011],
  ['Karol Bagh', 77.19, 28.6519],
  ['Rajouri Garden', 77.1223, 28.6415],
  ['Vasant Kunj', 77.159, 28.52],
  ['Shahpur Jat', 77.2154, 28.5494],
  ['Nizamuddin', 77.244, 28.591],
  ['GK', 77.2375, 28.547],
  ['Okhla', 77.276, 28.5355],
  ['Aerocity', 77.121, 28.5485],
  ['Dwarka', 77.046, 28.5921],
  ['Cyber Hub', 77.0888, 28.495],
  ['Golf Course Rd', 77.1, 28.452],
  ['Gurugram', 77.065, 28.4687],
  ['Noida', 77.326, 28.57],
  ['Film City', 77.318, 28.596],
  ['Indirapuram', 77.37, 28.642],
  ['Faridabad', 77.3178, 28.4089],
  ['Mayur Vihar', 77.295, 28.608],
  ['North Campus', 77.21, 28.688],
];

// Shown from the city zoom upward; the rest only once you're looking at the city itself.
export const CORE_PLACES = new Set(['Delhi', 'Gurugram', 'Noida']);

// Where most people are: their names show as soon as the dot cloud does (a bit earlier, larger and
// brighter than the rest), so the globe never shows people without saying where they are.
export const MAJOR_PLACES = new Set([
  'Connaught Place',
  'Hauz Khas',
  'Saket',
  'Vasant Kunj',
  'Nizamuddin',
  'Majnu ka Tilla',
  'Chandni Chowk',
  'Karol Bagh',
  'Dwarka',
  'Indirapuram',
  'Faridabad',
]);

export const placesGeoJSON = () => ({
  type: 'FeatureCollection',
  features: PLACES.map(([name, lng, lat]) => ({
    type: 'Feature',
    properties: { name, core: CORE_PLACES.has(name), major: MAJOR_PLACES.has(name) },
    geometry: { type: 'Point', coordinates: [lng, lat] },
  })),
});
