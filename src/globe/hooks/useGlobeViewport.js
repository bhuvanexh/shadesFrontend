import { useCallback, useRef, useState } from 'react';
import { altitudeToZoomHysteretic, computeBbox } from '../../utils/globeMath';

// 1° tolerance was 0.5° originally — bumped to reduce emit churn while the
// user is actively zooming/panning. Each emit triggers a fresh cluster fetch,
// and during a smooth zoom we'd otherwise cross the threshold ~every frame,
// causing the dot layer to thrash between resolutions.
const BBOX_TOL_DEG = 1.0;

// "Are these two viewports basically the same?" — avoids the render loop
// react-globe.gl triggers by firing onZoom on every auto-rotate frame.
const isSameViewport = (prev, next) => {
  if (!prev || !next) return false;
  if (prev.zoom !== next.zoom) return false;
  const a = prev.bbox;
  const b = next.bbox;
  if (!a || !b) return a === b;
  for (let i = 0; i < 4; i++) {
    if (Math.abs(a[i] - b[i]) > BBOX_TOL_DEG) return false;
  }
  return true;
};

// Tracks camera state and emits { zoom, bbox } for the cluster query.
// Throttles emissions to at most one every 500ms AND only when zoom or bbox
// actually changes by more than 1° on any corner. Without this guard the
// auto-rotate produces a continuous stream of onZoom events that re-render
// the world view, which retriggers onZoom, etc. — classic render storm.
export const useGlobeViewport = (globeRef) => {
  const [state, setState] = useState({ zoom: 0, bbox: [-180, -85, 180, 85] });

  // last value WE EMITTED to state — used for the equality check
  const emittedRef = useRef(state);
  // last value the callback computed but hasn't yet flushed (rate limited)
  const pendingRef = useRef(null);
  // active throttle timer
  const timerRef = useRef(null);

  const onViewportChange = useCallback((pov) => {
    if (!pov || typeof pov.altitude !== 'number') return;
    const { altitude, lat, lng } = pov;
    // Hysteresis reference is the last zoom we committed to (emittedRef). A
    // tiny altitude wobble near a band boundary therefore holds the current
    // zoom instead of flip-flopping the H3 resolution every frame.
    const zoom = altitudeToZoomHysteretic(altitude, emittedRef.current.zoom);
    const next = {
      zoom,
      bbox: computeBbox(lat, lng, altitude, zoom) || [-180, -85, 180, 85],
    };

    if (isSameViewport(emittedRef.current, next)) {
      pendingRef.current = null;
      return;
    }
    pendingRef.current = next;

    if (timerRef.current) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const flush = pendingRef.current;
      pendingRef.current = null;
      if (!flush) return;
      if (isSameViewport(emittedRef.current, flush)) return;
      emittedRef.current = flush;
      setState(flush);
    }, 500);
  }, []);

  return { zoom: state.zoom, bbox: state.bbox, onViewportChange };
};

export default useGlobeViewport;
