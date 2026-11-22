import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

import { DELHI, WORLD, FLY, ZOOM, INTRO_SEEN_KEY } from './config';
import buildStyle from './style/buildStyle';
import paint from './style/paint';
import addOverlays, { OVERLAY_IDS, eventsToGeoJSON } from './style/overlays';
import { createMarkerSync } from './markers/signs';
import { addPlaceLabels } from './markers/places';
import { addCityPins } from './markers/cities';
import addTrafficLights from './trafficLights';
import PALETTES from '../theme/palettes';

export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const hasSeenIntro = () => {
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false; // private browsing / storage disabled — just play the intro
  }
};

const markIntroSeen = () => {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    /* non-fatal */
  }
};

/**
 * Owns the single mapboxgl.Map instance.
 *
 * React owns none of the canvas: markers are imperative DOM synced on 'render'
 * (see markers/signs.js). This component is the seam between the two worlds,
 * which is why almost everything here lives in refs rather than state.
 *
 * Props:
 *   events      — already filtered; becomes the clustered source's data
 *   theme       — 'dawn' | 'day' | 'dusk' | 'night'
 *   onOpenEvent — called with an event's properties when a sticker is tapped
 *   onCloseCard — called when the empty map is clicked
 *   onIntroPlay — called with the intro's duration when the first-visit intro starts
 *   controlsRef — assigned { flyToDelhi, flyToWorld } so chrome can drive the camera
 *   onZoomedOutChange — called ONLY when the zoomed-out threshold is crossed
 */
const MapView = ({
  events,
  theme,
  onOpenEvent,
  onCloseCard,
  onIntroPlay,
  controlsRef,
  onZoomedOutChange,
  effectiveTime,
  userLocation,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);
  const placesRef = useRef(null);
  const citiesRef = useRef(null);
  const userMarkerRef = useRef(null);
  const trafficCleanupRef = useRef(null);
  const introTimerRef = useRef(null);
  const loadedRef = useRef(false);

  // Handlers change identity on most renders. Markers are cached and must NOT be
  // rebuilt for that, so they read the latest handler through these refs.
  const openRef = useRef(onOpenEvent);
  openRef.current = onOpenEvent;
  const closeRef = useRef(onCloseCard);
  closeRef.current = onCloseCard;
  const zoomedOutRef = useRef(onZoomedOutChange);
  zoomedOutRef.current = onZoomedOutChange;
  const introRef = useRef(onIntroPlay);
  introRef.current = onIntroPlay;

  // Last reported threshold state. A flyTo fires 'zoom' on every animation frame,
  // so reporting the raw zoom would re-render the whole page a few hundred times per
  // flight. The chrome only needs the boolean, so only the boolean crosses into React.
  const wasZoomedOutRef = useRef(null);

  // Theme is read inside the one-time init, so keep a ref to avoid making it a dep
  // (a theme change must never re-create the map).
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const eventsRef = useRef(events);
  eventsRef.current = events;
  const effectiveTimeRef = useRef(effectiveTime);
  effectiveTimeRef.current = effectiveTime;
  const userLocationRef = useRef(userLocation);
  userLocationRef.current = userLocation;

  const syncUserLocation = () => {
    const map = mapRef.current;
    const location = userLocationRef.current;
    if (!map || !loadedRef.current || !location) return;
    window.clearTimeout(introTimerRef.current);
    const coordinates = [location.lng, location.lat];
    if (!userMarkerRef.current) {
      const element = document.createElement('div');
      element.className = 'user-location-marker';
      element.setAttribute('role', 'img');
      element.setAttribute('aria-label', 'Your approximate location');
      userMarkerRef.current = new mapboxgl.Marker({ element, anchor: 'center' })
        .setLngLat(coordinates)
        .addTo(map);
    } else userMarkerRef.current.setLngLat(coordinates);
    map.flyTo({ center: coordinates, zoom: 11.5, pitch: 45, duration: 1800 });
  };

  // ── Create the map ONCE. ────────────────────────────────────────────────
  // Empty deps is deliberate and load-bearing: re-running this would leak a WebGL
  // context. StrictMode double-mounts in dev, which the cleanup below handles.
  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current) return undefined;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const seen = hasSeenIntro();
    const startTheme = themeRef.current;

    let map;
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: buildStyle(PALETTES[startTheme]),
        projection: 'globe',
        ...(seen ? DELHI : WORLD),
        antialias: true,
        attributionControl: true, // ToS — must stay visible
      });
    } catch (err) {
      console.error('[map] failed to create:', err);
      return undefined;
    }

    mapRef.current = map;

    map.on('error', (e) =>
      console.error('[mapbox]', e?.error?.status ?? '', e?.error?.message || e?.error),
    );

    // One zoom handler for everything zoom-driven: overlay visibility (cheap, direct
    // DOM class toggles) plus the throttled-by-change threshold report into React.
    const handleZoom = () => {
      const z = map.getZoom();
      placesRef.current?.onZoom(z);
      citiesRef.current?.onZoom(z);

      const zoomedOut = z < ZOOM.zoomedOut;
      if (zoomedOut !== wasZoomedOutRef.current) {
        wasZoomedOutRef.current = zoomedOut;
        zoomedOutRef.current?.(zoomedOut);
      }
    };

    const handleClick = () => closeRef.current?.();

    map.on('load', () => {
      loadedRef.current = true;
      const p = PALETTES[themeRef.current];

      map.setFog(p.fog);
      addOverlays(map, p, eventsToGeoJSON(eventsRef.current || [], effectiveTimeRef.current));
      paint(map, p, themeRef.current);

      markersRef.current = createMarkerSync(map, openRef);
      placesRef.current = addPlaceLabels(map, eventsRef.current || []);
      citiesRef.current = addCityPins(map, () => flyToDelhi());
      trafficCleanupRef.current = addTrafficLights(map, containerRef.current, themeRef.current);
      syncUserLocation();

      // 'render' fires whenever tiles or the camera settle — the only reliable
      // signal that clustered features have changed.
      map.on('render', markersRef.current.sync);
      map.on('zoom', handleZoom);
      map.on('click', handleClick);

      // Seed visibility and the threshold for the starting camera.
      handleZoom();

      if (!seen && !userLocationRef.current) {
        introRef.current?.(FLY.intro);
        markIntroSeen();
        // Let the intro line land before the camera moves, so it reads as a title
        // card rather than something flashing past.
        introTimerRef.current = window.setTimeout(() => {
          map.flyTo({ ...DELHI, duration: FLY.intro, curve: 1.6, essential: true });
        }, 1300);
      }
    });

    return () => {
      window.clearTimeout(introTimerRef.current);
      loadedRef.current = false;
      markersRef.current?.destroy();
      placesRef.current?.destroy();
      citiesRef.current?.destroy();
      userMarkerRef.current?.remove();
      trafficCleanupRef.current?.destroy();
      markersRef.current = null;
      placesRef.current = null;
      citiesRef.current = null;
      userMarkerRef.current = null;
      trafficCleanupRef.current = null;
      map.remove(); // releases the WebGL context — without this, StrictMode leaks one
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!userLocation) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      return;
    }
    syncUserLocation();
  }, [userLocation?.lat, userLocation?.lng]);

  useEffect(() => {
    trafficCleanupRef.current?.setTheme(theme);
  }, [theme]);

  // ── Camera controls, exposed to the chrome ──────────────────────────────
  const flyToDelhi = () => {
    window.clearTimeout(introTimerRef.current);
    closeRef.current?.();
    mapRef.current?.flyTo({ ...DELHI, duration: FLY.toDelhi, curve: 1.6, essential: true });
  };

  const flyToWorld = () => {
    window.clearTimeout(introTimerRef.current);
    closeRef.current?.();
    mapRef.current?.flyTo({ ...WORLD, duration: FLY.toWorld, curve: 1.4, essential: true });
  };

  const surprise = (event) => {
    const coordinates = event.location?.coordinates || [event.lng, event.lat];
    mapRef.current?.flyTo({
      center: coordinates,
      zoom: 15,
      pitch: 62,
      bearing: (mapRef.current?.getBearing() || 0) + 40,
      duration: 2400,
      curve: 1.8,
      essential: true,
    });
    mapRef.current?.once('moveend', () => {
      document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
      const selected = [...document.querySelectorAll('.sign-wrap')].find(
        (node) => node.dataset.eventId === event.id,
      );
      selected?.classList.add('hot');
      openRef.current?.(event);
    });
  };

  useEffect(() => {
    if (controlsRef)
      controlsRef.current = { flyToDelhi, flyToWorld, surprise, flyToLocation: syncUserLocation };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlsRef]);

  // ── Theme → paint. NEVER a style rebuild. ───────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    paint(map, PALETTES[theme], theme);
  }, [theme]);

  // ── Events → source data ────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource(OVERLAY_IDS.events);
    if (!source) return;

    source.setData(eventsToGeoJSON(events || [], effectiveTime));
    markersRef.current?.invalidate();
  }, [events, effectiveTime]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    placesRef.current?.destroy();
    placesRef.current = addPlaceLabels(map, events || []);
    placesRef.current.onZoom(map.getZoom());
  }, [events]);

  return <div ref={containerRef} className="map-canvas" aria-label="Map of events in Delhi NCR" />;
};

export default MapView;
