import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import buildStyle from '../../map/style/buildStyle';
import PALETTES from '../../theme/palettes';

// A small map for placing venue pins in the admin console (spec §14: no typed coordinates).
// /admin is the one page outside the map shell, so the main map isn't mounted here: this is
// still the only map on screen (DECISIONS, Phase 8). Lazy-loaded with the admin chunk.
const DELHI = [77.209, 28.6139];

const PinMap = forwardRef(function PinMap(_props, ref) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pinRef = useRef(null);
  const readyRef = useRef(null);

  useEffect(() => {
    const token = import.meta.env.VITE_MAPBOX_TOKEN;
    if (!token || !containerRef.current) return undefined;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: buildStyle(PALETTES.night),
      center: DELHI,
      zoom: 10.5,
      attributionControl: false, // compact ⓘ added below (Mapbox terms)
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');
    readyRef.current = new Promise((resolve) => map.once('load', resolve));
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Same interface as the main map's pickPlace: start(point, onMove) → { move, stop }.
  useImperativeHandle(ref, () => ({
    start: (point, onMove) => {
      const map = mapRef.current;
      if (!map) return { move: () => {}, stop: () => {} };
      pinRef.current?.stop();
      const el = document.createElement('div');
      el.className = 'pick-pin';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', 'Venue pin. Drag it, or click the map, to move it.');
      const marker = new mapboxgl.Marker({ element: el, draggable: true, anchor: 'bottom' })
        .setLngLat(point ? [point.lng, point.lat] : map.getCenter())
        .addTo(map);
      const emit = () => {
        const p = marker.getLngLat();
        onMove({ lng: Number(p.lng.toFixed(6)), lat: Number(p.lat.toFixed(6)) });
      };
      const onClick = (e) => {
        marker.setLngLat(e.lngLat);
        emit();
      };
      marker.on('dragend', emit);
      map.on('click', onClick);
      const show = (p) => map.jumpTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 15) });
      if (point) show(point);
      else emit();
      const handle = {
        move: (p) => {
          marker.setLngLat([p.lng, p.lat]);
          show(p);
        },
        stop: () => {
          marker.remove();
          map.off('click', onClick);
          if (pinRef.current === handle) pinRef.current = null;
        },
      };
      pinRef.current = handle;
      return handle;
    },
  }));

  if (!import.meta.env.VITE_MAPBOX_TOKEN)
    return <p className="admin-note">Add VITE_MAPBOX_TOKEN to show the map.</p>;
  return <div ref={containerRef} className="admin-pin-map" aria-label="Map for the venue pin" />;
});

export default PinMap;
