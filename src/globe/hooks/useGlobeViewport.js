import { useCallback, useRef, useState } from 'react';
import { altitudeToZoom, computeBbox } from '../../utils/globeMath';

const BBOX_TOL_DEG = 0.5;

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
// Throttles emissions to at most one every 300ms AND only when zoom or bbox
// actually changes by more than 0.5° on any corner. Without this guard the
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
    const next = {
      zoom: altitudeToZoom(altitude),
      bbox: computeBbox(lat, lng, altitude) || [-180, -85, 180, 85],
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
    }, 300);
  }, []);

  return { zoom: state.zoom, bbox: state.bbox, onViewportChange };
};

export default useGlobeViewport;
