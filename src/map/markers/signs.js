import mapboxgl from 'mapbox-gl';
import { OVERLAY_IDS } from '../style/overlays';
import { ZOOM } from '../config';
import { isUnder, mapChrome } from '../chrome';

const formatTime = (value) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date(value))
    .replace(/\s/g, '')
    .toLowerCase()
    .replace(':00', '');

const eventEl = (props, onOpen, index, map, coords) => {
  const starts = new Date(props.startsAt).getTime();
  const ends = new Date(props.endsAt || starts + 10800000).getTime();
  const live = starts <= Number(props.effectiveTime) && Number(props.effectiveTime) < ends;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'sign-wrap on';
  el.setAttribute('role', 'button');
  el.style.setProperty('--on', `${(index % 12) * 0.06}s`);
  el.dataset.eventId = props.id;
  const sign = document.createElement('span');
  sign.className = 'sign';
  sign.style.setProperty('--flicker', `${(index % 7) * -0.6}s`);
  if (live) {
    const dot = document.createElement('span');
    dot.className = 'live';
    dot.title = 'Happening now';
    sign.append(dot);
  }
  const many = Number(props.venueCount) > 1;
  const venue = String(props.venueName || '').split(' · ')[0];
  const word = document.createElement('span');
  word.className = 'w';
  // Up to 14 characters, with "…" when cut (Phase 38: "Poetry Corne" read like a typo, N34).
  const text = String(many ? venue : props.shortLabel || props.title || 'Event');
  word.textContent = text.length > 14 ? `${text.slice(0, 13).trimEnd()}…` : text;
  const sep = document.createElement('span');
  sep.className = 'sep';
  const time = document.createElement('span');
  time.className = 't';
  time.textContent = many ? `${props.venueCount} plans` : formatTime(props.startsAt);
  sign.append(word, sep, time);
  const tip = document.createElement('span');
  tip.className = 'pt';
  el.append(sign, tip);
  el.setAttribute(
    'aria-label',
    many
      ? `${props.venueName}: ${props.venueCount} plans here. Open the list`
      : `${live ? 'Happening now, ' : ''}${props.shortLabel || props.title}, ${props.venueName}, ${formatTime(props.startsAt)}`,
  );
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
    el.classList.add('hot');
    onOpen({ ...props, isLive: live });
    if (!many) map.easeTo({ center: coords, zoom: Math.max(map.getZoom(), 14), duration: 1000 });
  });
  return el;
};

const bunchEl = (map, props, coords) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'bunch-sign';
  el.setAttribute('role', 'button');
  const plans = props.plans || props.point_count;
  el.textContent = `${plans} on`;
  el.setAttribute('aria-label', `${plans} events here, zoom in`);
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    map.getSource(OVERLAY_IDS.events)?.getClusterExpansionZoom(props.cluster_id, (err, zoom) => {
      if (!err) map.easeTo({ center: coords, zoom: zoom + 0.4, duration: 800 });
    });
  });
  return el;
};

// Spec §17: at most 25 DOM nodes as map markers. Signs and count pills are interactive DOM, so
// they are capped; every event is also drawn as a GPU dot (overlays.js "events-dots"), so one
// past the cap stays visible and tappable.
export const MAX_DOM_SIGNS = 22;

// Roughly where a sign lands on screen, without measuring the page while the map moves.
const signBox = (props, { x, y }) => {
  if (props.cluster) return { x1: x - 32, x2: x + 32, y1: y - 18, y2: y + 18 };
  const word = Number(props.venueCount) > 1 ? props.venueName : props.shortLabel || props.title;
  const half = (92 + 8 * Math.min(14, String(word || '').length)) / 2;
  return { x1: x - half, x2: x + half, y1: y - 42, y2: y };
};

const overlaps = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

const priority = (props, now) => {
  if (props.cluster) return 2e15 + (props.plans || props.point_count);
  const starts = new Date(props.startsAt).getTime();
  const ends = new Date(props.endsAt || starts + 10800000).getTime();
  const live = starts <= now && now < ends;
  return (live ? 1e15 : 0) - starts / 1e3;
};

export const createMarkerSync = (map, onOpenRef) => {
  let cache = new Map();
  let onScreen = new Map();
  let dataVersion = 0;
  const sync = () => {
    if (map.getZoom() < ZOOM.zoomedOut) {
      for (const marker of onScreen.values()) marker.remove();
      onScreen.clear();
      return;
    }
    if (!map.getSource(OVERLAY_IDS.events) || !map.isSourceLoaded(OVERLAY_IDS.events)) return;
    const next = new Map();
    const bounds = map.getBounds();
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    const chrome = mapChrome({ width, height, mode: 'events' });
    const seen = new Set();
    const candidates = [];
    for (const feature of map.querySourceFeatures(OVERLAY_IDS.events)) {
      const props = feature.properties;
      const coords = feature.geometry?.coordinates;
      if (!coords || !bounds.contains(coords)) continue;
      const key = `${props.cluster ? `c${props.cluster_id}` : `e${props.id}`}v${dataVersion}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const box = signBox(props, map.project(coords));
      if (isUnder(box, chrome)) continue;
      candidates.push({ key, props, coords, box });
    }
    const now = Date.now();
    candidates.sort((a, b) => priority(b.props, now) - priority(a.props, now));
    // One sign never covers another: the later plan waits as its amber dot until there is room.
    const placed = [];
    for (const { key, props, coords, box } of candidates) {
      if (placed.length >= MAX_DOM_SIGNS) break;
      if (!props.cluster && placed.some((other) => overlaps(box, other))) continue;
      placed.push(box);
      let marker = cache.get(key);
      if (!marker) {
        const element = props.cluster
          ? bunchEl(map, props, coords)
          : eventEl(props, (event) => onOpenRef.current?.(event), cache.size, map, coords);
        marker = new mapboxgl.Marker({
          element,
          anchor: props.cluster ? 'center' : 'bottom',
        }).setLngLat(coords);
        cache.set(key, marker);
      }
      next.set(key, marker);
      if (!onScreen.has(key)) marker.addTo(map);
    }
    for (const [key, marker] of onScreen) if (!next.has(key)) marker.remove();
    onScreen = next;
  };
  const invalidate = () => {
    for (const marker of onScreen.values()) marker.remove();
    onScreen.clear();
    cache.clear();
    dataVersion += 1;
  };
  const destroy = () => {
    for (const marker of onScreen.values()) marker.remove();
    onScreen.clear();
    cache.clear();
  };
  return { sync, invalidate, destroy };
};

export default createMarkerSync;
