import mapboxgl from 'mapbox-gl';
import { SHADE_GLOW, POP_FILL } from '../../theme/palettes';
import { OVERLAY_IDS } from '../style/overlays';
import { ZOOM } from '../config';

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
  el.style.setProperty('--c', props.typeColor || POP_FILL[props.shade] || '#ffffff');
  el.style.setProperty('--glow', props.typeColor || SHADE_GLOW[props.shade] || '#ffffff');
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
  const word = document.createElement('span');
  word.className = 'w';
  word.textContent = String(props.shortLabel || props.title || 'Event').slice(0, 12);
  const sep = document.createElement('span');
  sep.className = 'sep';
  const time = document.createElement('span');
  time.className = 't';
  time.textContent = formatTime(props.startsAt);
  sign.append(word, sep, time);
  const tip = document.createElement('span');
  tip.className = 'pt';
  el.append(sign, tip);
  el.setAttribute(
    'aria-label',
    `${live ? 'Happening now, ' : ''}${props.shortLabel || props.title}, ${props.venueName}, ${formatTime(props.startsAt)}`,
  );
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
    el.classList.add('hot');
    onOpen({ ...props, isLive: live });
    map.easeTo({ center: coords, zoom: Math.max(map.getZoom(), 14), duration: 1000 });
  });
  return el;
};

const bunchEl = (map, props, coords) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'bunch-sign';
  el.setAttribute('role', 'button');
  el.textContent = `${props.point_count} on`;
  el.setAttribute('aria-label', `${props.point_count} events here, zoom in`);
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    map.getSource(OVERLAY_IDS.events)?.getClusterExpansionZoom(props.cluster_id, (err, zoom) => {
      if (!err) map.easeTo({ center: coords, zoom: zoom + 0.4, duration: 800 });
    });
  });
  return el;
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
    for (const feature of map.querySourceFeatures(OVERLAY_IDS.events)) {
      const props = feature.properties;
      const coords = feature.geometry?.coordinates;
      if (!coords) continue;
      const key = `${props.cluster ? `c${props.cluster_id}` : `e${props.id}`}v${dataVersion}`;
      if (next.has(key)) continue;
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
