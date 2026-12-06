import mapboxgl from 'mapbox-gl';
import { PEOPLE } from './config';
import { PEOPLE_IDS } from './layers';
import { pillItem } from './data';
import { RINGS } from './faces';
import { SHADE_SVG } from './shadeIcons';
import { avatarSrc } from '../../constants/profile';

// A living globe (Phase 38a): two quiet signs that the dots are people.
//   - Twinkle: every ~2.4 s a few people in view light up softly and fade (a tiny GeoJSON source and
//     paint transitions; the GPU does the fading).
//   - Bubble: every ~6 s one speech bubble over someone in view, "@kabir_22 · Seedhe Maut"; a tap
//     opens their preview. One DOM node (spec §17 budget), never over a taste label.
// Both skip their turn while the camera moves, in hidden tabs, while a panel or the intro is open,
// outside People mode, and never run with reduced motion. Nothing here touches React.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const busy = (map) =>
  document.hidden ||
  map.isMoving() ||
  Boolean(document.querySelector('.shell-panel, .intro')) ||
  reducedMotion();

const pick = (list, n) => {
  const copy = [...list];
  const out = [];
  while (copy.length && out.length < n)
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  return out;
};

export const createAmbient = (map, { onOpen }) => {
  let people = [];
  let shade = 'all';
  let selfId = null;
  let active = false;
  let lastBubbleId = null;

  /**
   * People whose dot is on screen, clear of the top bar and the HUD; `margin` keeps a bubble's
   * half-width inside the screen.
   */
  const inView = (margin = 0) => {
    const bounds = map.getBounds();
    if (!bounds) return [];
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    return people.filter((p) => {
      if (p.id === selfId || !bounds.contains([p.lng, p.lat])) return false;
      const { x, y } = map.project([p.lng, p.lat]);
      return (
        x > margin &&
        x < width - margin &&
        y > PEOPLE.chromeTop + 40 &&
        y < height - PEOPLE.chromeBottom - 20
      );
    });
  };

  // ── Twinkle ────────────────────────────────────────────────────────────
  const twinkle = () => {
    const source = map.getSource(PEOPLE_IDS.twinkleSource);
    if (!active || !source || busy(map)) return;
    const lit = pick(inView(), PEOPLE.twinkleCount);
    if (!lit.length) return;
    source.setData({
      type: 'FeatureCollection',
      features: lit.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: { colour: RINGS[shade !== 'all' ? shade : p.shades[0] || 'music'] },
      })),
    });
    map.setPaintProperty(PEOPLE_IDS.twinkle, 'circle-opacity', 0.75);
    window.setTimeout(() => {
      if (map.getLayer(PEOPLE_IDS.twinkle))
        map.setPaintProperty(PEOPLE_IDS.twinkle, 'circle-opacity', 0);
    }, 1000);
  };

  // ── Bubble ─────────────────────────────────────────────────────────────
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'dot-bubble';
  const face = document.createElement('img');
  face.className = 'dot-bubble-face';
  face.alt = '';
  const name = document.createElement('span');
  name.className = 'dot-bubble-name';
  const icon = document.createElement('span');
  icon.className = 'dot-bubble-icon';
  icon.setAttribute('aria-hidden', 'true');
  const title = document.createElement('span');
  title.className = 'dot-bubble-title';
  const what = document.createElement('span');
  what.className = 'dot-bubble-what';
  what.append(icon, title);
  el.append(face, name, what);
  const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom', offset: [0, -14] });
  el.removeAttribute('role');
  let shownFor = null;
  let hideTimer = 0;
  el.addEventListener('click', (event) => {
    event.stopPropagation();
    if (shownFor) onOpen?.(shownFor);
  });

  const hideBubble = () => {
    window.clearTimeout(hideTimer);
    if (!shownFor) return;
    el.classList.remove('is-shown');
    const leaving = shownFor;
    shownFor = null;
    window.setTimeout(() => {
      if (!shownFor && leaving) marker.remove();
    }, 300);
  };

  // Screen boxes of the taste labels on show, so a bubble never sits on one.
  const labelBoxes = () =>
    [...document.querySelectorAll('.taste-label')].map((n) => n.getBoundingClientRect());
  const clearOfLabels = (p, boxes) => {
    const rect = map.getContainer().getBoundingClientRect();
    const { x, y } = map.project([p.lng, p.lat]);
    const px = rect.left + x;
    const py = rect.top + y;
    // The bubble is about 200 × 44 px, above the dot.
    const b = { l: px - 110, r: px + 110, t: py - 70, btm: py };
    return !boxes.some((o) => b.l < o.right && o.left < b.r && b.t < o.bottom && o.top < b.btm);
  };

  const bubble = () => {
    if (!active || busy(map)) return;
    const zoom = map.getZoom();
    // Close up the pills already name everyone; far out there are too few pixels.
    if (zoom >= PEOPLE.tier3Min || zoom < PEOPLE.levels.localMin - 0.5) {
      hideBubble();
      return;
    }
    const boxes = labelBoxes();
    const candidates = pick(
      inView(116).filter((p) => p.id !== lastBubbleId && pillItem(p, shade)),
      12,
    );
    const person = candidates.find((p) => clearOfLabels(p, boxes));
    if (!person) {
      hideBubble();
      return;
    }
    const item = pillItem(person, shade);
    hideBubble();
    window.setTimeout(() => {
      if (!active || busy(map)) return;
      face.src = avatarSrc(person.avatarId, 'sm') || '';
      name.textContent = `@${person.username}`;
      icon.innerHTML = SHADE_SVG[item.shade] || ''; // constant markup from shadeIcons.js
      title.textContent = item.title;
      el.style.setProperty('--bubble-accent', RINGS[item.shade] || RINGS.music);
      el.setAttribute('aria-label', `@${person.username} loves ${item.title}. Open their preview`);
      marker.setLngLat([person.lng, person.lat]).addTo(map);
      shownFor = person;
      lastBubbleId = person.id;
      requestAnimationFrame(() => el.classList.add('is-shown'));
      hideTimer = window.setTimeout(hideBubble, PEOPLE.bubbleShowMs);
    }, 320);
  };

  const twinkleTimer = window.setInterval(twinkle, PEOPLE.twinkleMs);
  const bubbleTimer = window.setInterval(bubble, PEOPLE.bubbleMs);
  // The first bubble shouldn't wait the full interval.
  const firstBubble = window.setTimeout(bubble, 2000);
  map.on('movestart', hideBubble);

  return {
    setPeople(next, nextShade, nextSelf) {
      people = next || [];
      shade = nextShade || 'all';
      selfId = nextSelf || null;
      if (shownFor && !people.some((p) => p.id === shownFor.id)) hideBubble();
    },
    setActive(on) {
      active = on;
      if (!on) hideBubble();
    },
    destroy() {
      window.clearInterval(twinkleTimer);
      window.clearInterval(bubbleTimer);
      window.clearTimeout(firstBubble);
      window.clearTimeout(hideTimer);
      map.off('movestart', hideBubble);
      marker.remove();
    },
  };
};

export default createAmbient;
