import { LAYER_IDS } from './style/buildStyle';

const FRAME_MS = 50;
const MAX_ROUTES = 24;

// Screen-space traces follow projected road geometry. Pause during camera
// movement so the accent never floats away from the road beneath it.
export const addTrafficLights = (map, host, initialTheme = 'night') => {
  const canvas = document.createElement('canvas');
  canvas.className = 'traffic-light-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return { setTheme() {}, destroy() {} };
  }
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let theme = initialTheme;
  let routes = [];
  let frame = 0;
  let lastFrame = 0;
  let moving = map.isMoving();
  let disposed = false;
  let width = 0;
  let height = 0;
  let ratio = 1;
  const startedAt = performance.now();
  const enabled = () =>
    !disposed &&
    theme === 'night' &&
    !motion.matches &&
    !document.hidden &&
    // A full-screen page (the room) covers the map: nothing to light (Phase 48).
    !document.documentElement.hasAttribute('data-map-covered') &&
    !moving &&
    map.getZoom() >= 10;
  const clear = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    clear();
  };
  const resize = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
  };
  const positionAt = (route, distance) => {
    for (let i = 1; i < route.points.length; i += 1) {
      const b = route.points[i];
      if (b.distance < distance) continue;
      const a = route.points[i - 1];
      const t = (distance - a.distance) / (b.distance - a.distance || 1);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    return route.points[route.points.length - 1];
  };
  const draw = (time) => {
    frame = 0;
    if (!enabled() || !routes.length) {
      clear();
      return;
    }
    frame = requestAnimationFrame(draw);
    if (time - lastFrame < FRAME_MS) return;
    lastFrame = time;
    clear();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const elapsed = (time - startedAt) / 1000;
    // Sodium-amber streetlights (Delhi noir, spec §15).
    const light = '255,181,71';
    ctx.lineCap = 'round';
    routes.forEach((route, i) => {
      const direction = i % 3 === 0 ? -1 : 1;
      const progress =
        (elapsed * (16 + (i % 5) * 3) + route.length * ((i * 0.371) % 1)) % route.length;
      const distance = direction === 1 ? progress : route.length - progress;
      const head = positionAt(route, distance);
      if (head.x < -20 || head.x > width + 20 || head.y < -20 || head.y > height + 20) return;
      const fade = Math.min(1, progress / 22, (route.length - progress) / 22);
      const pulse = 0.8 + 0.2 * Math.sin(elapsed * 0.8 + i);
      // Sample the tail along the road too: no diagonal joins at corners or wrap.
      for (let step = 6; step > 0; step -= 1) {
        const a = distance - direction * step * 3;
        const b = distance - direction * (step - 1) * 3;
        if (a < 0 || a > route.length || b < 0 || b > route.length) continue;
        const start = positionAt(route, a);
        const end = positionAt(route, b);
        ctx.strokeStyle = 'rgba(' + light + ',' + ((7 - step) / 6) * 0.25 * fade * pulse + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(' + light + ',' + 0.6 * fade * pulse + ')';
      ctx.shadowColor = 'rgba(' + light + ',.45)';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  };
  const refresh = () => {
    stop();
    canvas.hidden = theme !== 'night';
    if (!enabled() || !map.getLayer(LAYER_IDS.roadMajor)) return;
    resize();
    const keys = new Set();
    const next = [];
    for (const feature of map.queryRenderedFeatures({ layers: [LAYER_IDS.roadMajor] })) {
      const lines =
        feature.geometry?.type === 'MultiLineString'
          ? feature.geometry.coordinates
          : feature.geometry?.type === 'LineString'
            ? [feature.geometry.coordinates]
            : [];
      for (const coordinates of lines) {
        if (coordinates.length < 2) continue;
        const endpoints = [coordinates[0], coordinates[coordinates.length - 1]]
          .map((point) => point.map((n) => n.toFixed(5)).join(':'))
          .sort()
          .join('/');
        if (keys.has(endpoints)) continue;
        keys.add(endpoints);
        let length = 0;
        const points = coordinates.map((coordinate) => map.project(coordinate));
        if (points.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y)))
          continue;
        points.forEach((point, index) => {
          if (index)
            length += Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y);
          point.distance = length;
        });
        if (length >= 100) next.push({ points, length });
      }
    }
    routes = next.sort((a, b) => b.length - a.length).slice(0, MAX_ROUTES);
    if (routes.length) frame = requestAnimationFrame(draw);
  };
  const onMoveStart = () => {
    moving = true;
    stop();
  };
  const onMoveEnd = () => {
    moving = false;
    refresh();
  };
  map.on('movestart', onMoveStart);
  map.on('moveend', onMoveEnd);
  map.on('idle', refresh);
  map.on('resize', refresh);
  motion.addEventListener('change', refresh);
  const covered = new MutationObserver(refresh);
  covered.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-map-covered'],
  });
  document.addEventListener('visibilitychange', refresh);
  refresh();
  return {
    setTheme(next) {
      if (next !== theme) {
        theme = next;
        refresh();
      }
    },
    destroy() {
      disposed = true;
      stop();
      map.off('movestart', onMoveStart);
      map.off('moveend', onMoveEnd);
      map.off('idle', refresh);
      map.off('resize', refresh);
      motion.removeEventListener('change', refresh);
      covered.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      canvas.remove();
    },
  };
};

export default addTrafficLights;
