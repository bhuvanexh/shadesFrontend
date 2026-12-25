import mapboxgl from 'mapbox-gl';
import { PEOPLE } from './config';
import { SHADE_SVG } from './shadeIcons';
import { placeLabels } from './data';
import { chooseClusters, mergeAreas } from './regions';
import { isUnder, mapChrome } from '../chrome';
import { avatarSrc } from '../../constants/profile';

// Tier 1 taste labels (spec §7.2): one label per area group, cycling through the items that are
// distinctive there. A fixed pool of at most PEOPLE.maxTasteLabels DOM markers is reused; which
// areas get one is decided only when the camera settles (greedy, biggest groups first, no
// overlaps). Text cycles on ONE shared timer that pauses while the camera moves, in hidden tabs,
// and never runs with reduced motion (a static item is shown instead).
// Zooming out below PEOPLE.levels.localMin, crowded areas merge into regions, and far out into
// one Delhi NCR label (regions.js).

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const makeSlot = (onOpen) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'taste-label';
  const item = document.createElement('span');
  item.className = 'taste-item';
  const icon = document.createElement('span');
  icon.className = 'taste-icon';
  const title = document.createElement('span');
  title.className = 'taste-title';
  item.append(icon, title);
  const sub = document.createElement('span');
  sub.className = 'taste-sub';
  // A few faces of the people there (Phase 38a), so a label reads as people, not a number.
  const faces = document.createElement('span');
  faces.className = 'taste-faces';
  faces.setAttribute('aria-hidden', 'true');
  const place = document.createElement('span');
  place.className = 'taste-place';
  const count = document.createElement('span');
  count.className = 'taste-count';
  sub.append(faces, place, count);
  el.append(item, sub);
  const slot = { el, item, icon, title, faces, place, count, area: null, index: 0, marker: null };
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    if (slot.area) onOpen(slot.area);
  });
  slot.marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' });
  el.removeAttribute('role'); // a button, not an image (Mapbox sets role=img)
  return slot;
};

/** The cycling item: a shade icon (on the All chip) and the title as plain text. */
const setItem = (slot, item, showIcon) => {
  const svg = showIcon && item ? SHADE_SVG[item.shade] || '' : '';
  if (slot.icon.dataset.shade !== (svg ? item.shade : '')) {
    slot.icon.innerHTML = svg; // constant markup from shadeIcons.js
    slot.icon.dataset.shade = svg ? item.shade : '';
  }
  slot.icon.hidden = !svg;
  slot.title.textContent = item ? item.title : '';
};

export const createTasteLabels = (map, { onOpen }) => {
  let levels = { local: [], region: [], ncr: [] };
  let shade = 'all';
  let active = false;
  const pool = [];
  const shown = new Set();

  const render = (slot) => {
    const { area } = slot;
    const item = area.items[slot.index % Math.max(1, area.items.length)];
    setItem(slot, item, shade === 'all');
    // Region and NCR labels are compact: name and count only (CSS hides the item line).
    slot.el.classList.toggle('is-region', Boolean(area.level && area.level !== 'local'));
    const faceKey = (area.faces || []).join(',');
    if (slot.faces.dataset.key !== faceKey) {
      slot.faces.replaceChildren(
        ...(area.faces || []).map((id) => {
          const img = document.createElement('img');
          img.src = avatarSrc(id, 'sm') || '';
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          return img;
        }),
      );
      slot.faces.dataset.key = faceKey;
    }
    slot.faces.hidden = !faceKey;
    slot.place.textContent = area.locality;
    slot.count.textContent = ` · ${area.count}`;
    slot.el.setAttribute(
      'aria-label',
      `${area.locality}: ${area.count} ${area.count === 1 ? 'person' : 'people'}${
        item ? `, loves ${item.title}` : ''
      }. ${area.level && area.level !== 'local' ? 'Zoom in' : 'Open the area'}`,
    );
  };

  const hideAll = () => {
    for (const slot of pool) {
      if (shown.has(slot)) slot.marker.remove();
      slot.area = null;
    }
    shown.clear();
  };

  // Mapbox reports both 'moveend' and 'idle' when the camera settles. If nothing a label depends
  // on changed since the last decision (data, camera, screen size), there is nothing to redo.
  let lastKey = '';
  const cameraKey = () => {
    const c = map.getCenter();
    const el = map.getContainer();
    return [
      active,
      map.getZoom().toFixed(2),
      c.lng.toFixed(4),
      c.lat.toFixed(4),
      map.getPitch().toFixed(1),
      map.getBearing().toFixed(1),
      el.clientWidth,
      el.clientHeight,
    ].join('|');
  };

  const sync = () => {
    const key = cameraKey();
    if (key === lastKey) return;
    lastKey = key;
    if (!active || map.getZoom() >= PEOPLE.tier1Max || !levels.local.length) {
      hideAll();
      return;
    }
    const bounds = map.getBounds();
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const chrome = mapChrome({ width, height, mode: 'people' });
    // Close in, every local area; further out, crowded ones merge (regions.js).
    const areas =
      map.getZoom() >= PEOPLE.levels.localMin
        ? levels.local
        : chooseClusters(levels, {
            project: (c) => map.project(c),
            inView: (c, q) =>
              bounds.contains(c) &&
              q.y - PEOPLE.labelBox.height >= PEOPLE.chromeTop &&
              q.y <= height - PEOPLE.chromeBottom,
            box: PEOPLE.labelBox,
          });
    const candidates = [];
    for (const area of areas) {
      if (!bounds.contains(area.center)) continue;
      const { x, y } = map.project(area.center);
      if (y - PEOPLE.labelBox.height < PEOPLE.chromeTop || y > height - PEOPLE.chromeBottom)
        continue;
      const h = area.level && area.level !== 'local' ? PEOPLE.levels.regionLabelHeight : undefined;
      const half = PEOPLE.labelBox.width / 2;
      const box = { x1: x - half, x2: x + half, y1: y - (h || PEOPLE.labelBox.height), y2: y };
      if (isUnder(box, chrome)) continue;
      candidates.push({ area, count: area.count, h, x, y });
    }
    const placed = placeLabels(candidates, PEOPLE.labelBox, PEOPLE.maxTasteLabels);
    // Keep a slot on the same area when it stays placed, so its text doesn't jump.
    const wanted = new Map(placed.map((p) => [p.area.id, p.area]));
    const next = new Set();
    for (const slot of pool) {
      if (slot.area && wanted.has(slot.area.id)) {
        slot.area = wanted.get(slot.area.id);
        wanted.delete(slot.area.id);
        next.add(slot);
      }
    }
    for (const area of wanted.values()) {
      let slot = pool.find((s) => !next.has(s));
      if (!slot) {
        if (pool.length >= PEOPLE.maxTasteLabels) break;
        slot = makeSlot((a) => onOpen?.(a));
        pool.push(slot);
      }
      slot.area = area;
      slot.index = 0;
      next.add(slot);
    }
    for (const slot of pool) {
      if (next.has(slot)) {
        render(slot);
        slot.marker.setLngLat(slot.area.center);
        if (!shown.has(slot)) slot.marker.addTo(map);
      } else if (shown.has(slot)) {
        slot.marker.remove();
        slot.area = null;
      }
    }
    shown.clear();
    next.forEach((slot) => shown.add(slot));
  };

  // One timer for every label.
  const timer = window.setInterval(() => {
    if (!shown.size || document.hidden || map.isMoving() || prefersReducedMotion()) return;
    for (const slot of shown) {
      if (!slot.area || slot.area.items.length < 2 || slot.area.level) continue;
      slot.el.classList.add('is-fading');
      window.setTimeout(() => {
        if (!slot.area) return;
        slot.index += 1;
        render(slot);
        slot.el.classList.remove('is-fading');
      }, PEOPLE.labelFadeMs);
    }
  }, PEOPLE.labelCycleMs);

  return {
    sync,
    setAreas(next, nextShade) {
      const local = next || [];
      levels = { local, region: mergeAreas(local, 'region'), ncr: mergeAreas(local, 'ncr') };
      shade = nextShade || 'all';
      for (const slot of pool) slot.area = null;
      hideAll();
      lastKey = ''; // new data: decide again
      sync();
    },
    setActive(on) {
      active = on;
      sync();
    },
    destroy() {
      window.clearInterval(timer);
      hideAll();
      lastKey = '';
    },
  };
};

export default createTasteLabels;
