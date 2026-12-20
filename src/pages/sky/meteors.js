// Shooting stars (Phase 43): the meteors, drawn on ONE canvas in front of the globe. Imperative: React
// never re-renders for a frame. Each meteor carries one real star (an id); when it leaves the screen
// its star waits a little and crosses again, so a sky of 20 stars stays busy without repeating at once.

const COLORS = Object.freeze([
  { head: '#ffffff', tail: '191,246,255' }, // cool white (most)
  { head: '#fff3d6', tail: '255,210,140' }, // amber
  { head: '#ffe4f0', tail: '255,160,205' }, // pink
]);

/** A stable colour for a star id: mostly white, some amber, some pink. */
export const colorFor = (id) => {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const r = h % 20;
  return COLORS[r < 14 ? 0 : r < 17 ? 1 : 2];
};

/**
 * A path across a w×h screen. Most fall from the upper right towards the lower left; some the other
 * way. Slow enough to tap: one crossing takes 7–11 s.
 */
export const newPath = (w, h, rand = Math.random) => {
  const leftward = rand() < 0.7;
  const angle = ((14 + rand() * 24) * Math.PI) / 180; // below the horizon
  const dx = (leftward ? -1 : 1) * Math.cos(angle);
  const dy = Math.sin(angle);
  // Start just above the top edge, or off the side it comes from, in the upper part of the screen.
  const fromTop = rand() < 0.6;
  const x0 = fromTop
    ? leftward
      ? w * (0.35 + rand() * 0.75)
      : w * (-0.1 + rand() * 0.75)
    : leftward
      ? w + 30
      : -30;
  const y0 = fromTop ? -30 : h * (0.02 + rand() * 0.35);
  const seconds = 7 + rand() * 4;
  const speed = Math.hypot(w, h) / seconds; // px per second
  const length = 90 + rand() * 80; // the tail, px
  return { x0, y0, dx, dy, speed, length };
};

/** Where the head is after `t` seconds of flight. */
export const headAt = (p, t) => ({ x: p.x0 + p.dx * p.speed * t, y: p.y0 + p.dy * p.speed * t });

/** Past the screen, tail and all. */
export const gone = (p, t, w, h) => {
  const { x, y } = headAt(p, t);
  const m = p.length + 40;
  return x < -m || x > w + m || y > h + m;
};

const distToSegment = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy || 1;
  const k = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
  return Math.hypot(px - (ax + k * vx), py - (ay + k * vy));
};

/** The meteor a tap at (x, y) means: within `slop` px of its head or tail, nearest first. */
export const hitTest = (heads, x, y, slop = 30) => {
  let best = null;
  for (const m of heads) {
    const tailX = m.x - m.dx * m.length * 0.6;
    const tailY = m.y - m.dy * m.length * 0.6;
    const d = Math.min(
      Math.hypot(x - m.x, y - m.y) - 8,
      distToSegment(x, y, m.x, m.y, tailX, tailY),
    );
    if (d <= slop && (!best || d < best.d)) best = { m, d };
  }
  return best?.m || null;
};

/** Still stars for reduced motion: spread over the upper sky, stable per id. */
export const stillSpot = (id, w, h) => {
  let a = 7;
  let b = 13;
  for (const ch of String(id)) {
    a = (a * 33 + ch.charCodeAt(0)) % 10007;
    b = (b * 37 + ch.charCodeAt(0)) % 10009;
  }
  return { x: w * (0.08 + (a / 10007) * 0.84), y: h * (0.1 + (b / 10009) * 0.42) };
};

const TAIL_SPRITE = 200; // px; tails are drawn by stretching this

/** A tail, pre-drawn once per colour: transparent on the left, bright at the head on the right. */
const tailSprite = (color, dpr) => {
  const c = document.createElement('canvas');
  c.width = Math.round(TAIL_SPRITE * dpr);
  c.height = Math.round(4 * dpr);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, `rgba(${color.tail},0)`);
  grad.addColorStop(0.7, `rgba(${color.tail},0.35)`);
  grad.addColorStop(1, `rgba(${color.tail},0.95)`);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, c.height / 2);
  g.lineTo(c.width, 0);
  g.lineTo(c.width, c.height);
  g.closePath();
  g.fill();
  return c;
};

const glowSprite = (color, dpr) => {
  const size = Math.round(56 * dpr);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, color.head);
  grad.addColorStop(0.12, `rgba(${color.tail},0.9)`);
  grad.addColorStop(0.35, `rgba(${color.tail},0.25)`);
  grad.addColorStop(1, `rgba(${color.tail},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
};

/**
 * createMeteors(canvas, { reduced, max, onTap }) →
 *   { setStars(ids), catchNearest() → shot|null, remove(id), setTimeScale(k), destroy() }
 * A "shot" is { id, x, y, dx, dy, color } in CSS px: where the meteor was when it was caught.
 */
export default function createMeteors(canvas, { reduced = false, max = 12, onTap } = {}) {
  const ctx = canvas.getContext('2d');
  // Phones draw at 1.5× at most: meteors are soft glows, and the fill rate is what costs.
  const dpr = Math.min(window.innerWidth < 720 ? 1.5 : 2, window.devicePixelRatio || 1);
  const sprites = new Map();
  const sprite = (color) => {
    if (!sprites.has(color)) sprites.set(color, glowSprite(color, dpr));
    return sprites.get(color);
  };
  const tails = new Map();
  const tail = (color) => {
    if (!tails.has(color)) tails.set(color, tailSprite(color, dpr));
    return tails.get(color);
  };
  let w = 0;
  let h = 0;
  let ids = [];
  const flying = new Map(); // id → { path, t, color }
  const waitUntil = new Map(); // id → clock time it may fly again
  let clock = 0; // seconds of sky time (slows down while a star is open)
  let scale = 1;
  let target = 1;
  let lastSpawn = -10;
  let raf = 0;
  let lastNow = 0;

  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced) draw();
  };

  const heads = () =>
    reduced
      ? ids.map((id) => ({
          id,
          ...stillSpot(id, w, h),
          dx: 0,
          dy: 0,
          length: 0,
          color: colorFor(id),
        }))
      : [...flying.entries()].map(([id, f]) => ({
          id,
          ...headAt(f.path, f.t),
          dx: f.path.dx,
          dy: f.path.dy,
          length: f.path.length,
          color: f.color,
        }));

  const spawn = () => {
    if (flying.size >= Math.min(max, ids.length)) return;
    if (clock - lastSpawn < 0.8) return;
    const ready = ids.filter((id) => !flying.has(id) && (waitUntil.get(id) || 0) <= clock);
    if (!ready.length) return;
    const id = ready[Math.floor(Math.random() * ready.length)];
    flying.set(id, { path: newPath(w, h), t: 0, color: colorFor(id) });
    lastSpawn = clock;
  };

  const drawMeteor = (x, y, dx, dy, length, color, twinkle) => {
    // The tail: the pre-drawn sprite, rotated along the flight and stretched to its length.
    ctx.setTransform(dpr * dx, dpr * dy, -dpr * dy, dpr * dx, dpr * x, dpr * y);
    ctx.drawImage(tail(color), -length, -2, length, 4);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = 56 * twinkle;
    ctx.drawImage(sprite(color), x - s / 2, y - s / 2, s, s);
  };

  function draw() {
    ctx.clearRect(0, 0, w, h);
    if (reduced) {
      for (const m of heads()) {
        const s = 40;
        ctx.drawImage(sprite(m.color), m.x - s / 2, m.y - s / 2, s, s);
      }
      return;
    }
    for (const [id, f] of flying) {
      const { x, y } = headAt(f.path, f.t);
      const twinkle = 0.92 + 0.08 * Math.sin(clock * 9 + id.length);
      drawMeteor(x, y, f.path.dx, f.path.dy, f.path.length, f.color, twinkle);
    }
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0);
    lastNow = now;
    if (document.hidden) return;
    scale += (target - scale) * Math.min(1, dt * 4);
    const step = dt * scale;
    clock += step;
    for (const [id, f] of flying) {
      f.t += step;
      if (gone(f.path, f.t, w, h)) {
        flying.delete(id);
        waitUntil.set(id, clock + 1.5 + Math.random() * 6);
      }
    }
    spawn();
    draw();
  };

  const onPointer = (e) => {
    const r = canvas.getBoundingClientRect();
    const m = hitTest(
      heads(),
      e.clientX - r.left,
      e.clientY - r.top,
      e.pointerType === 'mouse' ? 18 : 30,
    );
    if (!m) return;
    e.preventDefault();
    onTap?.(take(m));
  };

  const take = (m) => {
    flying.delete(m.id);
    ids = ids.filter((id) => id !== m.id);
    if (reduced) draw();
    return { id: m.id, x: m.x, y: m.y, dx: m.dx || -0.8, dy: m.dy || 0.6, color: m.color };
  };

  resize();
  window.addEventListener('resize', resize);
  canvas.addEventListener('pointerdown', onPointer);
  if (!reduced) raf = requestAnimationFrame(frame);

  return {
    setStars(next) {
      ids = [...new Set(next)];
      for (const id of [...flying.keys()]) if (!ids.includes(id)) flying.delete(id);
      // The first few cross straight away, staggered, so the sky isn't empty on arrival.
      if (!reduced && clock === 0) lastSpawn = -10;
      if (reduced) draw();
    },
    /** "Catch one": the meteor nearest the middle, else one that's waiting, from the top right. */
    catchNearest() {
      const all = heads().filter((m) => m.x > 0 && m.x < w && m.y > 0 && m.y < h);
      if (all.length) {
        const best = all.reduce((a, b) =>
          Math.hypot(a.x - w / 2, a.y - h / 2) <= Math.hypot(b.x - w / 2, b.y - h / 2) ? a : b,
        );
        return take(best);
      }
      const id = ids[0];
      if (!id) return null;
      return take({ id, x: w * 0.85, y: h * 0.12, dx: -0.8, dy: 0.6, color: colorFor(id) });
    },
    remove(id) {
      flying.delete(id);
      ids = ids.filter((x) => x !== id);
      if (reduced) draw();
    },
    count: () => ids.length,
    setTimeScale(k) {
      target = k;
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointer);
    },
  };
}
