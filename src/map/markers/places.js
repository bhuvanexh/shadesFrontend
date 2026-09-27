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
  ['Connaught Place', 77.2167, 28.6315],
  ['Hauz Khas', 77.1943, 28.5535],
  ['Khan Market', 77.2273, 28.6003],
  ['Lodhi', 77.2197, 28.5859],
  ['Saket', 77.2066, 28.5245],
  ['Mehrauli', 77.1855, 28.5183],
  ['Chandni Chowk', 77.2303, 28.6506],
  ['Majnu ka Tilla', 77.2270, 28.7011],
  ['Karol Bagh', 77.1900, 28.6519],
  ['Rajouri Garden', 77.1223, 28.6415],
  ['Vasant Kunj', 77.1590, 28.5200],
  ['Shahpur Jat', 77.2154, 28.5494],
  ['Nizamuddin', 77.2440, 28.5910],
  ['GK', 77.2375, 28.5470],
  ['Okhla', 77.2760, 28.5355],
  ['Aerocity', 77.1210, 28.5485],
  ['Dwarka', 77.0460, 28.5921],
  ['Cyber Hub', 77.0888, 28.4950],
  ['Golf Course Rd', 77.1000, 28.4520],
  ['Gurugram', 77.0650, 28.4687],
  ['Noida 18', 77.3260, 28.5700],
  ['Film City', 77.3180, 28.5960],
  ['Indirapuram', 77.3700, 28.6420],
  ['Faridabad', 77.3178, 28.4089],
  ['Mayur Vihar', 77.2950, 28.6080],
  ['North Campus', 77.2100, 28.6880],
];

/**
 * Adds locality labels and returns a controller.
 * Labels are pointer-events: none (in CSS) so they never eat a sticker click.
 */
export const addPlaceLabels = (map) => {
  const els = [];
  const markers = [];

  for (const [name, lng, lat] of PLACES) {
    const el = document.createElement('div');
    el.className = 'evt-place';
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
    const show = zoom >= ZOOM.placesMin && zoom < ZOOM.placesMax;
    for (const el of els) el.classList.toggle('is-shown', show);
  };

  const destroy = () => {
    for (const m of markers) m.remove();
    els.length = 0;
    markers.length = 0;
  };

  return { onZoom, destroy };
};

export default addPlaceLabels;
