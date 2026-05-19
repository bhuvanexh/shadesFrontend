import { useEffect, useRef } from 'react';

// On first ready, animate camera to the user's coordinates with a soft altitude
// and pause briefly before auto-rotate resumes.
export const useFitToUser = (globeRef, location) => {
  const didFit = useRef(false);

  useEffect(() => {
    if (didFit.current) return undefined;
    if (!globeRef?.current) return undefined;
    if (!location?.coordinates || location.coordinates.length !== 2) return undefined;

    const [lng, lat] = location.coordinates;
    const globe = globeRef.current;
    if (typeof globe.pointOfView !== 'function') return undefined;

    // Wait a tick so react-globe.gl is mounted, then animate.
    const t = setTimeout(() => {
      try {
        globe.pointOfView({ lat, lng, altitude: 2.2 }, 1500);
        didFit.current = true;
      } catch (_) {
        // ignore — globe may not be ready yet
      }
    }, 200);

    return () => clearTimeout(t);
  }, [globeRef, location]);
};

export default useFitToUser;
