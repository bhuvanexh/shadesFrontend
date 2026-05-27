export const VIEW_MODES = {
  GLOBE_3D: '3d',
  MAP_2D: '2d',
  LIST: 'list',
};

export const VIEW_MODE_VALUES = Object.values(VIEW_MODES);

export const SHADE_IDS = ['music', 'cinema', 'books', 'hobbies', 'mood'];

// LOCATION_GRANULARITIES removed in the March 2026 location overhaul — the
// LocationPicker stores the user's literal pin, so precision is whatever the
// user chose. See docs/PRODUCT.md §4.2.

export const DEFAULT_LOCATION = { lng: 77.2090, lat: 28.6139, placeName: 'Delhi, India' };
