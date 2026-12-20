import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

import { DELHI, WORLD, FLY, ZOOM, zoomLevelOf } from './config';
import buildStyle from './style/buildStyle';
import paint from './style/paint';
import addOverlays, { OVERLAY_IDS, eventsToGeoJSON } from './style/overlays';
import { createMarkerSync } from './markers/signs';
import addTrafficLights from './trafficLights';
import PALETTES from '../theme/palettes';
import { PEOPLE } from './people/config';
import { PEOPLE_IDS, PERSON_LAYERS, addPeopleLayers, paintPeople } from './people/layers';
import { addFaceImages } from './people/faces';
import createAmbient from './people/ambient';
import createFireflies from './fireflies/layer';
import { emptyFeatureCollection } from './style/overlays';
import createTasteLabels from './people/tasteLabels';
import createPills from './people/pills';
import createCityHint from './markers/cityHint';

export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

// Development-only counters (Phase 3 acceptance): there must be exactly one map per page load,
// and at most 25 DOM nodes used as map markers (spec §17). Read window.__shadesMap in DevTools.
const devStats = () => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  window.__shadesMap ||= { instances: 0, loads: 0, domMarkers: 0, maxDomMarkers: 0 };
  return window.__shadesMap;
};
const countDomMarkers = () => {
  const stats = devStats();
  if (!stats) return;
  const n = document.querySelectorAll('.mapboxgl-marker').length;
  if (n !== stats.domMarkers) {
    stats.domMarkers = n;
    stats.maxDomMarkers = Math.max(stats.maxDomMarkers, n);
    if (n > 25) console.warn(`[map] ${n} DOM markers; the budget is 25 (spec §17)`);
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
 *   theme       — 'day' | 'night'
 *   onOpenEvent — called with an event's properties when a sticker is tapped
 *   onCloseCard — called when the empty map is clicked
 *   introPending — the first-visit intro is open (spec §16): start on the globe and hold there;
 *                  when it turns false the camera flies into Delhi
 *   controlsRef — assigned { flyToDelhi, flyToWorld } so chrome can drive the camera
 *   onZoomedOutChange — called ONLY when the zoomed-out threshold is crossed
 *   mode        — 'people' | 'events': which layers and DOM markers are live
 *   peopleData  — GeoJSON for the people dots (people mode)
 *   people      — decoded people in the active shade, for tier-3 pills
 *   areas       — decoded area groups, for tier-1 taste labels
 *   shade, selfId — active shade chip and the viewer's own id (own dot in pink)
 *   onOpenPerson, onOpenArea — taps on a dot / pill and on a taste label
 *   onViewportPeople — ids of people drawn in view, reported when the camera settles
 *   onViewportBounds — [west, south, east, north, bearing] of the view, reported when the camera settles
 *   fireflies, firefliesOn, onOpenFirefly — the sky ({ now, fireflies }), the person's switch, a tap
 */
const delhiFor = (mode) => (mode === 'people' ? { ...DELHI, zoom: PEOPLE.startZoom } : DELHI);
const tierOf = (z) => (z < PEOPLE.tier1Max ? 1 : z >= PEOPLE.tier3Min ? 3 : 2);
const EVENTS_MAX_ZOOM = 18;
const MapView = ({
  events,
  theme,
  onOpenEvent,
  onCloseCard,
  introPending = false,
  controlsRef,
  onZoomedOutChange,
  onZoomLevelChange,
  effectiveTime,
  userLocation,
  mode = 'people',
  peopleData,
  people,
  areas,
  shade = 'all',
  selfId = null,
  onOpenPerson,
  onOpenArea,
  onViewportPeople,
  onViewportBounds,
  fireflies = null,
  firefliesOn = true,
  onOpenFirefly,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);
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
  const zoomLevelRef = useRef(onZoomLevelChange);
  zoomLevelRef.current = onZoomLevelChange;
  const wasLevelRef = useRef(null);
  const introPendingRef = useRef(introPending);
  introPendingRef.current = introPending;
  // The camera is parked on the globe for the intro and still owes the flight into Delhi.
  const owesIntroFlyRef = useRef(false);
  const openPersonRef = useRef(onOpenPerson);
  openPersonRef.current = onOpenPerson;
  const openAreaRef = useRef(onOpenArea);
  openAreaRef.current = onOpenArea;
  const viewportPeopleRef = useRef(onViewportPeople);
  viewportPeopleRef.current = onViewportPeople;
  const viewportBoundsRef = useRef(onViewportBounds);
  viewportBoundsRef.current = onViewportBounds;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const peopleDataRef = useRef(peopleData);
  peopleDataRef.current = peopleData;
  // Latest labels/pills inputs: data can arrive before the map has loaded.
  const peopleInputsRef = useRef(null);
  peopleInputsRef.current = { people, areas, shade, selfId };
  const tasteRef = useRef(null);
  const pillsRef = useRef(null);
  const ambientRef = useRef(null);
  // Fireflies (Phase 41): drawn over both modes; the latest inputs are kept for when the map loads.
  const firefliesRef = useRef(null);
  const fireflyInputsRef = useRef({ fireflies, firefliesOn });
  fireflyInputsRef.current = { fireflies, firefliesOn };
  const openFireflyRef = useRef(onOpenFirefly);
  openFireflyRef.current = onOpenFirefly;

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

  // The 'you are here' dot. Placing it never moves the camera: a location that arrives on its own
  // (permission granted earlier) must not yank the map away (Phase 11).
  const placeUserMarker = () => {
    const map = mapRef.current;
    const location = userLocationRef.current;
    if (!map || !loadedRef.current || !location) return null;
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
    return coordinates;
  };
  const syncUserLocation = () => {
    const coordinates = placeUserMarker();
    if (!coordinates) return;
    window.clearTimeout(introTimerRef.current);
    mapRef.current.flyTo({ center: coordinates, zoom: 13, pitch: 45, duration: 1800 });
  };
  // Frame a box (you and the nearest plans) clear of the panel and the bottom bar.
  const fitToBounds = (bounds) => {
    const map = mapRef.current;
    if (!map || !bounds) return;
    placeUserMarker();
    window.clearTimeout(introTimerRef.current);
    const wide = window.innerWidth >= 768;
    map.fitBounds(bounds, {
      padding: { top: 150, bottom: wide ? 140 : 360, left: 50, right: wide ? 480 : 50 },
      maxZoom: 14.5,
      pitch: 45,
      duration: 1700,
      essential: true,
    });
  };
  // One event, from a list or a shared link: fly there, leaving room for the panel.
  const flyToEvent = (coordinates) => {
    const map = mapRef.current;
    if (!map || !coordinates) return;
    window.clearTimeout(introTimerRef.current);
    owesIntroFlyRef.current = false;
    const wide = window.innerWidth >= 768;
    map.flyTo({
      center: coordinates,
      zoom: Math.max(map.getZoom(), 14),
      pitch: 50,
      padding: { top: 0, bottom: wide ? 0 : 320, left: 0, right: wide ? 420 : 0 },
      duration: 2000,
      essential: true,
    });
  };

  // People layers and DOM labels are live only in People mode; Events signs only in Events mode.
  // Mode changes never rebuild the style.
  const applyMode = () => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const peopleMode = modeRef.current === 'people';
    map.setMaxZoom(peopleMode ? PEOPLE.maxZoom : EVENTS_MAX_ZOOM);
    map
      .getSource(PEOPLE_IDS.source)
      ?.setData(
        peopleMode ? peopleDataRef.current || emptyFeatureCollection : emptyFeatureCollection,
      );
    tasteRef.current?.setActive(peopleMode);
    pillsRef.current?.setActive(peopleMode);
    ambientRef.current?.setActive(peopleMode);
  };

  // ── Create the map ONCE. ────────────────────────────────────────────────
  // Empty deps is deliberate and load-bearing: re-running this would leak a WebGL
  // context. StrictMode double-mounts in dev, which the cleanup below handles.
  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current) return undefined;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const startAtWorld = introPendingRef.current;
    owesIntroFlyRef.current = startAtWorld;
    const startTheme = themeRef.current;

    let map;
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: buildStyle(PALETTES[startTheme]),
        projection: 'globe',
        ...(startAtWorld ? WORLD : delhiFor(modeRef.current)),
        antialias: true,
        // Mapbox terms: the logo and attribution must stay. The attribution is the compact ⓘ
        // (added below), which expands on tap.
        attributionControl: false,
      });
    } catch (err) {
      console.error('[map] failed to create:', err);
      return undefined;
    }

    mapRef.current = map;
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left');
    const stats = devStats();
    if (stats) {
      stats.instances += 1;
      window.__shadesMapRef = map; // development only: lets acceptance scripts drive the camera
      console.debug(`[map] instance #${stats.instances} created`);
    }

    map.on('error', (e) =>
      console.error('[mapbox]', e?.error?.status ?? '', e?.error?.message || e?.error),
    );

    // One zoom handler for everything zoom-driven: overlay visibility (cheap, direct
    // DOM class toggles) plus the throttled-by-change threshold report into React.
    const root = containerRef.current?.parentElement;
    let tier = null;
    const handleZoom = () => {
      const z = map.getZoom();

      // People tiers: a class on the page when a threshold is crossed, so stale DOM labels fade
      // out during the zoom instead of waiting for the camera to settle. Not React state.
      const nextTier = tierOf(z);
      if (nextTier !== tier) {
        tier = nextTier;
        if (root) root.dataset.tier = String(tier);
      }

      const zoomedOut = z < ZOOM.zoomedOut;
      if (zoomedOut !== wasZoomedOutRef.current) {
        wasZoomedOutRef.current = zoomedOut;
        zoomedOutRef.current?.(zoomedOut);
      }
      const level = zoomLevelOf(z);
      if (level !== wasLevelRef.current) {
        wasLevelRef.current = level;
        zoomLevelRef.current?.(level);
      }
    };

    // Taps on GPU-drawn things (event dots, the Delhi pin) are handled by their layers; any other
    // tap on the map closes the open card.
    const TAPPABLE = [
      ...PERSON_LAYERS,
      OVERLAY_IDS.eventsDots,
      OVERLAY_IDS.cityDots,
      OVERLAY_IDS.cityLabels,
    ];
    const isPerson = (f) => PERSON_LAYERS.includes(f.layer.id);
    const isCity = (f) =>
      f.layer.id === OVERLAY_IDS.cityDots || f.layer.id === OVERLAY_IDS.cityLabels;
    let cityHint = null;
    // Of the people under the pointer (hit areas overlap), the one whose dot is closest.
    const nearestPerson = (hits, point) => {
      let best = null;
      let bestD = Infinity;
      for (const f of hits) {
        if (!isPerson(f) || f.geometry?.type !== 'Point') continue;
        const p = map.project(f.geometry.coordinates);
        const d = (p.x - point.x) ** 2 + (p.y - point.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      return best;
    };
    const handleClick = (e) => {
      if (pinRef.current) return; // placing a venue pin: taps move the pin, nothing else
      const layers = TAPPABLE.filter((id) => map.getLayer(id));
      const hit = layers.length ? map.queryRenderedFeatures(e.point, { layers }) : [];
      if (!hit.length) {
        closeRef.current?.();
        return;
      }
      const person = nearestPerson(hit, e.point);
      const feature = person || hit[0];
      if (person) {
        openPersonRef.current?.(person.properties.id);
      } else if (feature.layer.id === OVERLAY_IDS.eventsDots) {
        const props = feature.properties;
        const t = Number(props.effectiveTime);
        const starts = new Date(props.startsAt).getTime();
        const ends = new Date(props.endsAt || starts + 10800000).getTime();
        openRef.current?.({ ...props, isLive: starts <= t && t < ends });
      } else if (feature.properties.live) {
        flyToDelhi();
      } else if (isCity(feature)) {
        cityHint?.tap(feature);
      }
    };
    const pointer = (on) => () => {
      map.getCanvas().style.cursor = on ? 'pointer' : '';
    };

    map.on('load', () => {
      loadedRef.current = true;
      const p = PALETTES[themeRef.current];

      map.setFog(p.fog);
      addOverlays(map, p, eventsToGeoJSON(eventsRef.current || [], effectiveTimeRef.current));
      addPeopleLayers(map, p);
      // Faces (Phase 38a): 24 small avatars, loaded once; until they arrive dots show.
      addFaceImages(map).catch(() => {});
      // Mapbox places the top layers' labels first. Locality names go above the usernames so a
      // crowd of usernames can't push them out (they'd only show when you drag or zoom in).
      for (const id of [OVERLAY_IDS.placeMajor, OVERLAY_IDS.placeLabels]) {
        if (map.getLayer(id)) map.moveLayer(id);
      }
      paint(map, p);
      if (stats) stats.loads += 1;

      markersRef.current = createMarkerSync(map, openRef);
      tasteRef.current = createTasteLabels(map, {
        onOpen: (area) => openAreaRef.current?.(area),
      });
      cityHint = createCityHint(map);
      pillsRef.current = createPills(map, {
        onOpen: (person) => openPersonRef.current?.(person.id),
      });
      ambientRef.current = createAmbient(map, {
        onOpen: (person) => openPersonRef.current?.(person.id),
      });
      const latest = peopleInputsRef.current;
      tasteRef.current.setAreas(latest.areas, latest.shade);
      pillsRef.current.setPeople(latest.people, latest.shade, latest.selfId);
      ambientRef.current.setPeople(latest.people, latest.shade, latest.selfId);
      firefliesRef.current = createFireflies(map, {
        onOpen: (id) => openFireflyRef.current?.(id),
      });
      const sky = fireflyInputsRef.current;
      firefliesRef.current.setVisible(sky.firefliesOn);
      firefliesRef.current.setFireflies(sky.fireflies?.fireflies, sky.fireflies?.now);
      applyMode();
      trafficCleanupRef.current = addTrafficLights(map, containerRef.current, themeRef.current);
      placeUserMarker();

      // Spec §17: no per-frame work during camera movement. DOM signs are re-chosen when the
      // camera settles ('moveend', 'idle') or the events source finishes loading new data;
      // while moving, existing markers stay attached to the map and the GPU dots stay live.
      let pending = 0;
      const syncSoon = () => {
        if (pending) return;
        pending = requestAnimationFrame(() => {
          pending = 0;
          markersRef.current?.sync();
          tasteRef.current?.sync();
          pillsRef.current?.sync();
          // Who is in view once the camera settles: the shell fetches match scores for them
          // (spec §7.2 label priority). Never during movement.
          if (
            modeRef.current === 'people' &&
            viewportPeopleRef.current &&
            map.getLayer(PEOPLE_IDS.dots)
          ) {
            const ids = new Set();
            for (const f of map.queryRenderedFeatures({ layers: [PEOPLE_IDS.dots] }))
              ids.add(f.properties.id);
            viewportPeopleRef.current([...ids]);
          }
          // The view, for the "☰ here" count and list and the "Quiet here" pill (Phase 10), in
          // both modes: [w, s, e, n, bearing]. Settled only.
          if (viewportBoundsRef.current) {
            const b = map.getBounds();
            if (b)
              viewportBoundsRef.current([
                b.getWest(),
                b.getSouth(),
                b.getEast(),
                b.getNorth(),
                map.getBearing(),
              ]);
          }
        });
      };
      // Pause sign animations while the camera moves (spec §17).
      map.on('movestart', () => root?.classList.add('is-moving'));
      map.on('moveend', () => root?.classList.remove('is-moving'));
      map.on('moveend', syncSoon);
      map.on('idle', syncSoon);
      map.on('sourcedata', (e) => {
        if (e.sourceId === OVERLAY_IDS.events && e.isSourceLoaded) syncSoon();
      });
      if (stats) map.on('idle', countDomMarkers);
      // One hover check per animation frame over everything tappable (overlapping layers made
      // per-layer enter/leave flicker). Only the cursor style changes: no React state.
      let hoverFrame = 0;
      let lastPoint = null;
      map.on('mousemove', (e) => {
        lastPoint = e.point;
        if (hoverFrame || e.originalEvent?.buttons) return;
        hoverFrame = requestAnimationFrame(() => {
          hoverFrame = 0;
          if (!lastPoint || !loadedRef.current) return;
          const layers = TAPPABLE.filter((id) => map.getLayer(id));
          const hits = layers.length ? map.queryRenderedFeatures(lastPoint, { layers }) : [];
          pointer(hits.length > 0)();
          cityHint?.hover(hits.find(isCity) || null);
        });
      });
      map.getCanvas().addEventListener('mouseleave', () => {
        pointer(false)();
        cityHint?.hover(null);
      });
      map.on('zoom', handleZoom);
      map.on('click', handleClick);

      // Seed visibility and the threshold for the starting camera.
      handleZoom();

      // The intro closed before the map finished loading: fly in now.
      if (owesIntroFlyRef.current && !introPendingRef.current) introFly();
    });

    return () => {
      window.clearTimeout(introTimerRef.current);
      loadedRef.current = false;
      markersRef.current?.destroy();
      tasteRef.current?.destroy();
      pillsRef.current?.destroy();
      ambientRef.current?.destroy();
      firefliesRef.current?.destroy();
      firefliesRef.current = null;
      cityHint?.destroy();
      tasteRef.current = null;
      pillsRef.current = null;
      ambientRef.current = null;
      userMarkerRef.current?.remove();
      trafficCleanupRef.current?.destroy();
      markersRef.current = null;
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
    placeUserMarker();
  }, [userLocation?.lat, userLocation?.lng]);

  useEffect(() => {
    trafficCleanupRef.current?.setTheme(theme);
  }, [theme]);

  // ── Camera controls, exposed to the chrome ──────────────────────────────
  const flyToDelhi = () => {
    window.clearTimeout(introTimerRef.current);
    closeRef.current?.();
    mapRef.current?.flyTo({
      ...delhiFor(modeRef.current),
      duration: FLY.toDelhi,
      curve: 1.6,
      essential: true,
    });
  };

  // Out of the intro and into Delhi (spec §16). Reduced motion: no flight, just the city.
  const introFly = () => {
    const map = mapRef.current;
    if (!map || !loadedRef.current || !owesIntroFlyRef.current) return;
    owesIntroFlyRef.current = false;
    const camera = delhiFor(modeRef.current);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: FLY.intro, curve: 1.6, essential: true });
  };

  const flyToWorld = () => {
    window.clearTimeout(introTimerRef.current);
    closeRef.current?.();
    mapRef.current?.flyTo({ ...WORLD, duration: FLY.toWorld, curve: 1.4, essential: true });
  };

  const surprise = (event, { onArrive } = {}) => {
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
      onArrive?.();
    });
  };

  const flyToArea = (center) =>
    mapRef.current?.flyTo({
      center,
      zoom: Math.max(mapRef.current.getZoom(), PEOPLE.areaZoom),
      duration: 1400,
      essential: true,
    });
  // "Quiet here" / "No plans here" pill (Phase 10): to the nearest people (a point) or plans (a
  // box), clear of an open side panel. Reduced motion jumps instead of flying.
  const recenter = (target) => {
    const map = mapRef.current;
    if (!map || !target) return;
    window.clearTimeout(introTimerRef.current);
    owesIntroFlyRef.current = false;
    const still = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (target.bounds) {
      const wide = window.innerWidth >= 768;
      const panel = wide && Boolean(document.querySelector('.shell-panel'));
      map.fitBounds(target.bounds, {
        padding: { top: 160, bottom: wide ? 140 : 240, left: 60, right: panel ? 480 : 60 },
        maxZoom: 14.5,
        duration: still ? 0 : 1600,
        essential: true,
      });
      return;
    }
    const camera = {
      center: [target.center.lng, target.center.lat],
      zoom: Math.max(map.getZoom(), PEOPLE.areaZoom),
    };
    if (still) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: 1500, essential: true });
  };
  // A merged cluster (region or Delhi NCR): fly in one step to where it splits (Phase 10).
  // Zoom to frame everything inside the cluster (so it splits into smaller ones), and always at
  // least a step closer than now, so a tap never just nudges the view (Phase 20).
  const flyToCluster = (cluster) => {
    const map = mapRef.current;
    if (!map) return;
    const still = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const floor =
      cluster.level === 'region' ? PEOPLE.levels.tapLocalZoom : PEOPLE.levels.tapRegionZoom;
    const fit = cluster.bounds
      ? map.cameraForBounds(cluster.bounds, {
          padding: { top: 170, bottom: 150, left: 70, right: 70 },
          maxZoom: PEOPLE.areaZoom,
        })
      : null;
    // Land where the labels still show (below the dot cloud) so the cluster splits into smaller
    // labels; if that is no real step from here (it would not split), go on into the dot cloud.
    const now = map.getZoom();
    const labelsMax = PEOPLE.tier1Max - 0.1;
    let zoom = Math.min(labelsMax, Math.max(fit?.zoom ?? 0, floor, now + 0.9));
    if (zoom < now + 0.3) zoom = Math.min(PEOPLE.areaZoom, now + 1.5);
    const camera = { center: fit?.center ?? cluster.center, zoom };
    if (still) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: 1400, essential: true });
  };
  const flyToPerson = (lngLat) =>
    mapRef.current?.flyTo({
      center: lngLat,
      zoom: Math.max(mapRef.current.getZoom(), PEOPLE.personZoom),
      duration: 1200,
      essential: true,
    });

  // "Your dot lights up" (Phase 36): after the welcome box, fly to your own dot and pulse a pink
  // ring on it once the camera settles. One temporary DOM node (spec §17 budget: 25), removed after
  // the animation. Reduced motion: jump there and show a still ring briefly.
  const pulseRef = useRef(null);
  const lightDot = (lngLat) => {
    const map = mapRef.current;
    if (!map) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const camera = { center: lngLat, zoom: Math.max(map.getZoom(), PEOPLE.personZoom) };
    const ring = () => {
      pulseRef.current?.remove();
      const el = document.createElement('div');
      el.className = 'dot-light';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<span></span><span></span><span></span>';
      const marker = new mapboxgl.Marker({ element: el }).setLngLat(lngLat).addTo(map);
      pulseRef.current = marker;
      window.setTimeout(() => {
        if (pulseRef.current === marker) pulseRef.current = null;
        marker.remove();
      }, 3600);
    };
    if (reduced) {
      map.jumpTo(camera);
      ring();
      return;
    }
    map.flyTo({ ...camera, duration: 1800, curve: 1.5, essential: true });
    map.once('moveend', ring);
  };

  // Venue pin for "Submit an event" (spec §13): one draggable marker on this map (one DOM node,
  // well inside the 25-node budget). Tapping the map moves it too. → { move(point), stop() }
  const pinRef = useRef(null);
  const pickPlace = (start, onMove) => {
    const map = mapRef.current;
    if (!map) return { move: () => {}, stop: () => {} };
    pinRef.current?.stop();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const el = document.createElement('div');
    el.className = 'pick-pin';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', 'Venue pin. Drag it, or tap the map, to move it.');
    const marker = new mapboxgl.Marker({ element: el, draggable: true, anchor: 'bottom' })
      .setLngLat(start ? [start.lng, start.lat] : map.getCenter())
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
    // The visible part of the map: above a bottom sheet, beside a side panel.
    const padding = () => {
      const r = document.querySelector('.shell-panel')?.getBoundingClientRect();
      const out = { top: 0, bottom: 0, left: 0, right: 0 };
      if (!r) return out;
      if (r.width >= window.innerWidth * 0.9) out.bottom = Math.max(0, window.innerHeight - r.top);
      else if (r.left > window.innerWidth / 2) out.right = window.innerWidth - r.left;
      else out.left = r.right;
      return out;
    };
    const show = (p) => {
      const camera = {
        center: [p.lng, p.lat],
        zoom: Math.max(map.getZoom(), 15),
        padding: padding(),
      };
      if (reduced) map.jumpTo(camera);
      else map.flyTo({ ...camera, duration: 1000, essential: true });
    };
    if (start) show(start);
    else emit();
    const handle = {
      move: (p, { fly = true } = {}) => {
        marker.setLngLat([p.lng, p.lat]);
        if (fly) show(p);
      },
      stop: () => {
        marker.remove();
        map.off('click', onClick);
        if (pinRef.current === handle) pinRef.current = null;
      },
    };
    pinRef.current = handle;
    return handle;
  };

  useEffect(() => {
    if (controlsRef)
      controlsRef.current = {
        flyToDelhi,
        flyToWorld,
        surprise,
        flyToLocation: syncUserLocation,
        fitToBounds,
        flyToEvent,
        flyToArea,
        flyToCluster,
        flyToPerson,
        lightDot,
        recenter,
        pickPlace,
      };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlsRef]);

  // ── Intro opened (replay) or closed ─────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    if (introPending) {
      // Replay from Settings: park on the globe behind the overlay.
      window.clearTimeout(introTimerRef.current);
      map.stop();
      map.jumpTo(WORLD);
      owesIntroFlyRef.current = true;
    } else introFly();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- introFly reads refs only
  }, [introPending]);

  // ── Theme → paint. NEVER a style rebuild. ───────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    paint(map, PALETTES[theme]);
    paintPeople(map, PALETTES[theme]);
  }, [theme]);

  // ── People → source data, labels and pills ─────────────────────────────
  useEffect(() => {
    applyMode();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- applyMode reads refs only
  }, [mode, peopleData]);
  useEffect(() => {
    tasteRef.current?.setAreas(areas, shade);
  }, [areas, shade]);
  useEffect(() => {
    pillsRef.current?.setPeople(people, shade, selfId);
    ambientRef.current?.setPeople(people, shade, selfId);
  }, [people, shade, selfId]);

  // ── Fireflies (Phase 41) ─────────────────────────────────────────────────
  useEffect(() => {
    firefliesRef.current?.setFireflies(fireflies?.fireflies, fireflies?.now);
  }, [fireflies]);
  useEffect(() => {
    firefliesRef.current?.setVisible(firefliesOn);
  }, [firefliesOn]);

  // ── Events → source data ────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const source = map.getSource(OVERLAY_IDS.events);
    if (!source) return;

    source.setData(eventsToGeoJSON(events || [], effectiveTime));
    markersRef.current?.invalidate();
  }, [events, effectiveTime]);

  return (
    <div
      ref={containerRef}
      className="map-canvas"
      role="region"
      aria-label={mode === 'people' ? 'Map of people in Delhi NCR' : 'Map of events in Delhi NCR'}
    />
  );
};

export default MapView;
