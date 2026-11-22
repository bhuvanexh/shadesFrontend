// Curated NCR locality names — the names people actually use, not every
// administrative ward. Ported from the prototype's PLACES.
//
// These are our own HTML markers because the basemap style deliberately carries no
// place labels (see style/buildStyle.js).
//
// NOTE: this is a display list. Phase 5 needs a canonical locality list with stable
// centroids for positioning people; see ROADMAP.md open question #10.

import mapboxgl from 'mapbox-gl';
import { ZOOM } from '../config';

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

/**
 * Adds locality labels and returns a controller.
 * Labels are pointer-events: none (in CSS) so they never eat a sticker click.
 */
const ALWAYS_VISIBLE = new Set(['Delhi', 'Gurugram', 'Noida']);
export const addPlaceLabels = (map, events = []) => {
  const els = [];
  const markers = [];

  const eventAreas = new Set(events.map((event) => String(event.area || '').toLowerCase()));
  for (const [name, lng, lat] of PLACES) {
    const relevant = ALWAYS_VISIBLE.has(name) || eventAreas.has(name.toLowerCase());
    if (!relevant) continue;
    const el = document.createElement('div');
    el.className = 'evt-place';
    el.dataset.core = String(ALWAYS_VISIBLE.has(name));
    el.textContent = name;
    const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
      .setLngLat([lng, lat])
      .addTo(map);
    els.push(el);
    markers.push(marker);
  }

  /** Locality names belong to the middle zooms: too far out they clutter, too far
   *  in the streets themselves carry the context. */
  const onZoom = (zoom) => {
    const showLocalities = zoom >= ZOOM.placesMin && zoom < ZOOM.placesMax;
    for (const el of els)
      el.classList.toggle(
        'is-shown',
        el.dataset.core === 'true' ? zoom > ZOOM.citiesMax : showLocalities,
      );
  };

  const destroy = () => {
    for (const m of markers) m.remove();
    els.length = 0;
    markers.length = 0;
  };

  return { onZoom, destroy };
};

export default addPlaceLabels;
