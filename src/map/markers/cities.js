// Globe-level city pins. Delhi NCR is 'live' and flies you in; the rest are 'soon',
// which is how the veiled world reads as a roadmap rather than as broken.
//
// PRODUCT.md §1: launch geography is Delhi NCR only.

import mapboxgl from 'mapbox-gl';
import { ZOOM } from '../config';

export const CITIES = [
  { name: '📍 Delhi NCR', lng: 77.21, lat: 28.61, live: true },
  { name: 'Mumbai', lng: 72.88, lat: 19.08 },
  { name: 'Bengaluru', lng: 77.59, lat: 12.97 },
  { name: 'Kolkata', lng: 88.36, lat: 22.57 },
  { name: 'Dubai', lng: 55.27, lat: 25.2 },
  { name: 'London', lng: -0.12, lat: 51.5 },
  { name: 'New York', lng: -74, lat: 40.71 },
  { name: 'Singapore', lng: 103.82, lat: 1.35 },
  { name: 'Tokyo', lng: 139.69, lat: 35.69 },
  { name: 'Berlin', lng: 13.4, lat: 52.52 },
];

/**
 * Adds city pins and returns a controller.
 * `onLiveClick` fires when the Delhi pin is tapped.
 */
export const addCityPins = (map, onLiveClick) => {
  const els = [];
  const markers = [];

  for (const city of CITIES) {
    const el = document.createElement(city.live ? 'button' : 'div');
    el.className = `evt-city sticker-surface${city.live ? ' is-live' : ''}`;
    if (city.live) {
      el.type = 'button';
      el.setAttribute('aria-label', 'Fly to Delhi NCR');
    }

    el.appendChild(document.createTextNode(city.name));
    const tag = document.createElement('small');
    tag.textContent = city.live ? 'live' : 'soon';
    el.appendChild(tag);

    if (city.live) {
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onLiveClick?.();
      });
    }

    const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([city.lng, city.lat])
      .addTo(map);

    els.push(el);
    markers.push(marker);
  }

  /** Pins are a world-view affordance; above the threshold they are noise. */
  const onZoom = (zoom) => {
    const hide = zoom > ZOOM.citiesMax;
    for (const el of els) el.classList.toggle('is-hidden', hide);
  };

  const destroy = () => {
    for (const m of markers) m.remove();
    els.length = 0;
    markers.length = 0;
  };

  return { onZoom, destroy };
};

export default addCityPins;
