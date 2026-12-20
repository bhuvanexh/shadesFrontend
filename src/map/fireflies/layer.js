import mapboxgl from 'mapbox-gl';
import { positionAt } from './drift';
import './fireflies.css';

// Fireflies over the map (Phase 41, spec §7.6), on both People and Events.
//   - At most 20 at once (10 on low-end phones): spec §17 allows 25 DOM markers in all. The newest
//     fireflies in view win, re-chosen when the camera settles and once a minute (they fly about a
//     kilometre an hour, so that is smooth enough).
//   - Mapbox moves the markers with the map; the glow and the wander are CSS (transform and opacity
//     only) and pause while the camera moves, in hidden tabs, and behind panels, the intro and
//     Rewind. Nothing here touches React.
//   - Hidden below city zoom (from the globe they would pile up) and when the person turned them off.

const MIN_ZOOM = 8.5;
const TOP_CLEAR = 84; // the top bar
const BOTTOM_CLEAR = 96; // the dock / HUD
const lowEnd = () => document.documentElement.dataset.lowend === 'true';
const cap = () => (lowEnd() ? 10 : 20);
const covered = () => Boolean(document.querySelector('.shell-panel, .intro, .rewind-layer, .room-layer'));

export const createFireflies = (map, { onOpen }) => {
  const container = map.getContainer();
  const pool = [];
  let list = [];
  let offset = 0; // server clock minus this clock, so everyone sees a firefly in the same place
  let visible = true;

  const make = () => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'firefly';
    el.setAttribute('aria-label', 'A firefly carrying a postcard. Tap to catch it.');
    // Each wanders on its own loop, out of step with the others.
    el.style.setProperty('--ff-delay', `${(-Math.random() * 9).toFixed(2)}s`);
    el.style.setProperty('--ff-dur', `${(7 + Math.random() * 5).toFixed(2)}s`);
    el.style.setProperty('--ff-blink', `${(2.2 + Math.random() * 1.6).toFixed(2)}s`);
    const wander = document.createElement('span');
    wander.className = 'ff-wander';
    const glow = document.createElement('span');
    glow.className = 'ff-glow';
    wander.append(glow);
    el.append(wander);
    const marker = new mapboxgl.Marker({ element: el });
    el.removeAttribute('role'); // it is a real button
    el.addEventListener('click', (event) => {
      event.stopPropagation();
      if (el.dataset.id) onOpen?.(el.dataset.id);
    });
    return { el, marker };
  };

  const place = () => {
    const chosen = [];
    if (visible && map.getZoom() >= MIN_ZOOM) {
      const bounds = map.getBounds();
      const now = Date.now() + offset;
      const { clientWidth: w, clientHeight: h } = container;
      for (const f of list) {
        if (chosen.length >= cap()) break;
        const pos = positionAt(f, now);
        if (!bounds?.contains(pos)) continue;
        const { x, y } = map.project(pos);
        if (y < TOP_CLEAR || y > h - BOTTOM_CLEAR || x < 10 || x > w - 10) continue;
        chosen.push({ id: f.id, pos });
      }
    }
    while (pool.length < chosen.length) pool.push(make());
    pool.forEach((p, i) => {
      const c = chosen[i];
      if (!c) {
        p.el.dataset.id = '';
        p.marker.remove();
        return;
      }
      p.el.dataset.id = c.id;
      p.marker.setLngLat(c.pos).addTo(map);
    });
  };

  const syncPause = () =>
    container.classList.toggle('ff-paused', document.hidden || map.isMoving() || covered());
  const onMoveStart = () => container.classList.add('ff-paused');
  const onMoveEnd = () => {
    place();
    syncPause();
  };
  map.on('movestart', onMoveStart);
  map.on('moveend', onMoveEnd);
  document.addEventListener('visibilitychange', syncPause);
  // Panels open and close without the map knowing: a cheap class check, no layout work.
  const pauseTimer = window.setInterval(syncPause, 1500);
  const moveTimer = window.setInterval(() => !document.hidden && place(), 60_000);

  return {
    /** list: [{ id, origin, heading, speedKmh, createdAt }] newest first; serverNow: its clock. */
    setFireflies(next, serverNow) {
      list = next || [];
      offset = serverNow ? new Date(serverNow).getTime() - Date.now() : 0;
      place();
    },
    setVisible(on) {
      visible = Boolean(on);
      place();
    },
    destroy() {
      map.off('movestart', onMoveStart);
      map.off('moveend', onMoveEnd);
      document.removeEventListener('visibilitychange', syncPause);
      window.clearInterval(pauseTimer);
      window.clearInterval(moveTimer);
      pool.forEach((p) => p.marker.remove());
      container.classList.remove('ff-paused');
    },
  };
};

export default createFireflies;
