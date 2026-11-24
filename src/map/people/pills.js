import mapboxgl from 'mapbox-gl';
import { PEOPLE } from './config';
import { pillItem, placeLabels } from './data';
import { hideNamesFor } from './layers';
import { avatarSrc } from '../../constants/profile';

// Tier 3 close-up pills (spec §7.2): "{username} · {their #1 item}" for at most PEOPLE.maxPills
// people in view, best priority first (stable random until Phase 5's match score). A fixed pool of
// DOM markers is reused and re-chosen only when the camera settles.

// Pill size estimate for collision (px): avatar + padding, then ~6.4 px per character.
const PILL = { base: 40, char: 6.4, maxWidth: 220, height: 30, offset: 8 };

const makeSlot = (onOpen) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'person-pill';
  const avatar = document.createElement('img');
  avatar.className = 'person-pill-avatar';
  avatar.alt = '';
  avatar.decoding = 'async';
  avatar.draggable = false;
  const name = document.createElement('span');
  name.className = 'person-pill-name';
  const item = document.createElement('span');
  item.className = 'person-pill-item';
  el.append(avatar, name, item);
  const slot = { el, avatar, name, item, person: null, marker: null };
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    if (slot.person) onOpen(slot.person);
  });
  slot.marker = new mapboxgl.Marker({ element: el, anchor: 'bottom', offset: [0, -8] });
  el.removeAttribute('role'); // a button, not an image (Mapbox sets role=img)
  return slot;
};

export const createPills = (map, { onOpen }) => {
  let people = [];
  let shade = 'all';
  let selfId = null;
  let active = false;
  const pool = [];
  const shown = new Set();

  const hideAll = () => {
    for (const slot of shown) slot.marker.remove();
    for (const slot of pool) slot.person = null;
    shown.clear();
    hideNamesFor(map, []);
  };

  const sync = () => {
    if (!active || map.getZoom() < PEOPLE.tier3Min || !people.length) {
      hideAll();
      return;
    }
    const bounds = map.getBounds();
    // Best priority first (your own pill always), skipping any that would overlap (spec §7.2).
    const height = map.getContainer().clientHeight;
    const candidates = [];
    for (const p of people) {
      if (!bounds.contains([p.lng, p.lat])) continue;
      const { x, y } = map.project([p.lng, p.lat]);
      if (y - PILL.height - PILL.offset < PEOPLE.chromeTop || y > height - PEOPLE.chromeBottom)
        continue;
      const item = pillItem(p, shade);
      const w = Math.min(
        PILL.maxWidth,
        PILL.base + PILL.char * (p.username.length + (item ? item.title.length + 2 : 0)),
      );
      candidates.push({
        person: p,
        x,
        y: y - PILL.offset,
        w,
        count: p.id === selfId ? 2 : 1 - p.priority,
      });
    }
    const chosen = placeLabels(
      candidates,
      { width: PILL.maxWidth, height: PILL.height, gap: 4 },
      PEOPLE.maxPills,
    ).map((c) => c.person);
    const wanted = new Map(chosen.map((p) => [p.id, p]));
    const next = new Set();
    for (const slot of pool) {
      if (slot.person && wanted.has(slot.person.id)) {
        next.add(slot);
        wanted.delete(slot.person.id);
      }
    }
    for (const person of wanted.values()) {
      let slot = pool.find((s) => !next.has(s));
      if (!slot) {
        if (pool.length >= PEOPLE.maxPills) break;
        slot = makeSlot((p) => onOpen?.(p));
        pool.push(slot);
      }
      slot.person = person;
      next.add(slot);
    }
    for (const slot of pool) {
      if (next.has(slot)) {
        const { person } = slot;
        const item = pillItem(person, shade);
        const src = avatarSrc(person.avatarId);
        if (!src) slot.avatar.removeAttribute('src');
        else if (slot.avatar.getAttribute('src') !== src) slot.avatar.src = src;
        slot.avatar.hidden = !src;
        slot.name.textContent = person.username;
        slot.item.textContent = item ? item.title : '';
        slot.el.classList.toggle('is-self', person.id === selfId);
        slot.el.classList.toggle('is-founding', person.founding > 0);
        slot.el.setAttribute(
          'aria-label',
          `@${person.username}${item ? `, loves ${item.title}` : ''}. Open preview`,
        );
        slot.marker.setLngLat([person.lng, person.lat]);
        if (!shown.has(slot)) slot.marker.addTo(map);
      } else if (shown.has(slot)) {
        slot.marker.remove();
        slot.person = null;
      }
    }
    shown.clear();
    next.forEach((slot) => shown.add(slot));
    hideNamesFor(
      map,
      [...shown].map((slot) => slot.person.id),
    );
  };

  return {
    sync,
    setPeople(next, nextShade, nextSelfId) {
      people = next || [];
      shade = nextShade || 'all';
      selfId = nextSelfId || null;
      hideAll();
      sync();
    },
    setActive(on) {
      active = on;
      sync();
    },
    destroy: hideAll,
  };
};

export default createPills;
