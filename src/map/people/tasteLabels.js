import mapboxgl from 'mapbox-gl';
import { PEOPLE } from './config';
import { SHADE_SVG } from './shadeIcons';
import { placeLabels } from './data';

// Tier 1 taste labels (spec §7.2): one label per area group, cycling through the items that are
// distinctive there. A fixed pool of at most PEOPLE.maxTasteLabels DOM markers is reused; which
// areas get one is decided only when the camera settles (greedy, biggest groups first, no
// overlaps). Text cycles on ONE shared timer that pauses while the camera moves, in hidden tabs,
// and never runs with reduced motion (a static item is shown instead).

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
  const place = document.createElement('span');
  place.className = 'taste-place';
  const count = document.createElement('span');
  count.className = 'taste-count';
  sub.append(place, count);
  el.append(item, sub);
  const slot = { el, item, icon, title, place, count, area: null, index: 0, marker: null };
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
  let areas = [];
  let shade = 'all';
  let active = false;
  const pool = [];
  const shown = new Set();

  const render = (slot) => {
    const { area } = slot;
    const item = area.items[slot.index % Math.max(1, area.items.length)];
    setItem(slot, item, shade === 'all');
    slot.place.textContent = area.locality;
    slot.count.textContent = ` · ${area.count}`;
    slot.el.setAttribute(
      'aria-label',
      `${area.locality}: ${area.count} ${area.count === 1 ? 'person' : 'people'}${
        item ? `, loves ${item.title}` : ''
      }. Open the area`,
    );
  };

  const hideAll = () => {
    for (const slot of pool) {
      if (shown.has(slot)) slot.marker.remove();
      slot.area = null;
    }
    shown.clear();
  };

  const sync = () => {
    if (!active || map.getZoom() >= PEOPLE.tier1Max || !areas.length) {
      hideAll();
      return;
    }
    const bounds = map.getBounds();
    const height = map.getContainer().clientHeight;
    const candidates = [];
    for (const area of areas) {
      if (!bounds.contains(area.center)) continue;
      const { x, y } = map.project(area.center);
      if (y - PEOPLE.labelBox.height < PEOPLE.chromeTop || y > height - PEOPLE.chromeBottom)
        continue;
      candidates.push({ area, count: area.count, x, y });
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
      if (!slot.area || slot.area.items.length < 2) continue;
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
      areas = next || [];
      shade = nextShade || 'all';
      for (const slot of pool) slot.area = null;
      hideAll();
      sync();
    },
    setActive(on) {
      active = on;
      sync();
    },
    destroy() {
      window.clearInterval(timer);
      hideAll();
    },
  };
};

export default createTasteLabels;
