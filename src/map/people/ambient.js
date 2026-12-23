import mapboxgl from 'mapbox-gl';
import { PEOPLE } from './config';
import { pillItem } from './data';
import { RINGS } from './faces';
import { SHADE_SVG } from './shadeIcons';
import { avatarSrc } from '../../constants/profile';

// A living globe (Phase 38a): two quiet signs that the dots are people.
//   - Twinkle: every ~2.4 s a few people in view light up softly and fade. Small DOM glows animated
//     by CSS (opacity and transform only), so the browser's compositor does it and the map itself
//     never redraws for it (Phase 38b: fading a map layer redrew the whole map ~10 times a second
//     while idle, measured at 4x CPU throttle).
//   - Bubble: every ~6 s one speech bubble over someone in view, "@kabir_22 · Seedhe Maut"; a tap
//     opens their preview. One DOM node (spec §17 budget), never over a taste label.
// Both skip their turn while the camera moves, in hidden tabs, while a panel or the intro is open,
// outside People mode, and never run with reduced motion. Nothing here touches React.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const busy = (map) =>
  document.hidden ||
  map.isMoving() ||
  Boolean(document.querySelector('.shell-panel, .intro, .rewind-layer, .room-layer, .sky-layer')) ||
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
  // A fixed pool of PEOPLE.twinkleCount glows (spec §17 DOM budget), reused every cycle.
  const glows = Array.from({ length: PEOPLE.twinkleCount }, () => {
    // Mapbox positions the outer element with a transform; the glow animates the inner one.
    const wrap = document.createElement('span');
    wrap.className = 'dot-twinkle-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    const el = document.createElement('span');
    el.className = 'dot-twinkle';
    wrap.append(el);
    // Each glow is removed when its animation ends, so an idle map holds none.
    const marker = new mapboxgl.Marker({ element: wrap });
    wrap.removeAttribute('role');
    el.addEventListener('animationend', () => {
      el.classList.remove('is-lit');
      marker.remove();
    });
    return { el, marker };
  });
  /** A full-screen page (the room) covers the map: nothing to animate (N178). */
  const covered = () => document.documentElement.hasAttribute('data-map-covered');

  const twinkle = () => {
    // Low-end phones skip the twinkle: <html data-lowend="true"> (set by the theme, as for the grain).
    if (document.documentElement.dataset.lowend === 'true') return;
    if (!active || busy(map) || covered()) return;
    const lit = pick(inView(), PEOPLE.twinkleCount);
    lit.forEach((p, i) => {
      const { el, marker } = glows[i];
      el.classList.remove('is-lit');
      el.style.setProperty('--glow', RINGS[shade !== 'all' ? shade : p.shades[0] || 'music']);
      // A small stagger so they don't all light at once.
      el.style.animationDelay = `${i * 180}ms`;
      marker.setLngLat([p.lng, p.lat]).addTo(map);
      // Restart the animation on the next frame (removing and re-adding the class).
      requestAnimationFrame(() => el.classList.add('is-lit'));
    });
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
    if (!active || busy(map) || covered()) return;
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
      if (!active || busy(map) || covered()) return;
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
      glows.forEach((g) => g.marker.remove());
    },
  };
};

export default createAmbient;
