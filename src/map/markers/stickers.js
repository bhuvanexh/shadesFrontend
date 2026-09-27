// Event stickers and cluster bubbles, as imperative DOM markers.
//
// Why not React: these are synced on the map's 'render' event, which fires many
// times a second during any camera move. Rendering them through React would mean a
// reconcile per frame. So React owns the surrounding UI (card, chips, dial, clock)
// and nothing inside the canvas.
//
// See SESSION_CONTEXT.md §3 for the invariants this file exists to satisfy.

import mapboxgl from 'mapbox-gl';
import { SHADE_IDS, shadeOf } from '../../constants/shadeCatalog';
import { OVERLAY_IDS } from '../style/overlays';

/** Deterministic tilt per event, so a sticker does not jump on re-create. */
const tiltFor = (seed) => ((seed * 37) % 21) - 10;

const hashSeed = (str) => {
  let h = 0;
  for (let i = 0; i < String(str).length; i += 1) h = (h * 31 + String(str).charCodeAt(i)) | 0;
  return Math.abs(h);
};

const stickerEl = (props, onOpen) => {
  const shade = shadeOf(props.shade);
  const seed = hashSeed(props.id);

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'evt-sticker';
  el.style.setProperty('--c', shade.color);
  el.style.setProperty('--rot', `${tiltFor(seed)}deg`);
  // Stagger the float loop so stickers do not bob in unison.
  el.style.setProperty('--delay', `${(seed % 7) * -0.5}s`);
  el.setAttribute('aria-label', props.title);
  el.textContent = shade.emoji;

  el.addEventListener('click', (ev) => {
    ev.stopPropagation(); // else the map's click handler closes the card immediately
    onOpen(props);
  });

  return el;
};

const bunchEl = (map, props, coords) => {
  const top = SHADE_IDS
    .map((id) => [id, Number(props[id]) || 0])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'evt-bunch';
  el.setAttribute('aria-label', `${props.point_count} events here, zoom in`);

  for (const [id] of top) {
    const span = document.createElement('span');
    span.className = 'e';
    span.textContent = shadeOf(id).emoji;
    el.appendChild(span);
  }
  const count = document.createElement('b');
  count.textContent = props.point_count;
  el.appendChild(count);

  el.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const source = map.getSource(OVERLAY_IDS.events);
    if (!source) return;
    source.getClusterExpansionZoom(props.cluster_id, (err, z) => {
      if (!err) map.easeTo({ center: coords, zoom: z + 0.4, duration: 900 });
    });
  });

  return el;
};

/**
 * Creates a marker syncer bound to one map.
 *
 * `onOpenRef` is a REF, not a callback. Markers are cached across renders, so
 * capturing a callback directly would pin the first render's closure — reading
 * `.current` at click time always calls the latest handler without rebuilding
 * a single marker.
 */
export const createMarkerSync = (map, onOpenRef) => {
  const cache = new Map();      // key → mapboxgl.Marker
  let onScreen = new Map();     // key → mapboxgl.Marker (currently added)

  const sync = () => {
    const source = map.getSource(OVERLAY_IDS.events);
    if (!source || !map.isSourceLoaded(OVERLAY_IDS.events)) return;

    const next = new Map();

    for (const f of map.querySourceFeatures(OVERLAY_IDS.events)) {
      const props = f.properties;
      const coords = f.geometry?.coordinates;
      if (!coords) continue;

      const key = props.cluster ? `c${props.cluster_id}` : `e${props.id}`;
      if (next.has(key)) continue; // tiles overlap; first one wins

      let marker = cache.get(key);
      if (!marker) {
        const el = props.cluster
          ? bunchEl(map, props, coords)
          : stickerEl(props, (p) => onOpenRef.current?.(p));
        marker = new mapboxgl.Marker({ element: el }).setLngLat(coords);
        cache.set(key, marker);
      }

      next.set(key, marker);
      if (!onScreen.has(key)) marker.addTo(map);
    }

    for (const [key, marker] of onScreen) {
      if (!next.has(key)) marker.remove();
    }
    onScreen = next;
  };

  /**
   * Call whenever the events source data changes.
   *
   * Mapbox REASSIGNS cluster ids on setData, so a cached `c<id>` would point at a
   * different cluster — or one that no longer exists. Event stickers keep stable
   * ids, so their cache entries survive.
   */
  const invalidateClusters = () => {
    for (const [key, marker] of onScreen) {
      if (key.startsWith('c')) {
        marker.remove();
        onScreen.delete(key);
      }
    }
    for (const key of [...cache.keys()]) {
      if (key.startsWith('c')) cache.delete(key);
    }
  };

  const destroy = () => {
    for (const marker of onScreen.values()) marker.remove();
    onScreen.clear();
    cache.clear();
  };

  return { sync, invalidateClusters, destroy };
};

export default createMarkerSync;
