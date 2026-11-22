import { useCallback, useEffect, useRef, useState } from 'react';

// Shared by guest discovery (near me) and the location chooser. Coordinates stay in memory;
// callers must never send them to the server (spec §4.5). Permission is requested
// by each caller; only the newest live request may update its local state.
export const useGeolocation = () => {
  const [state, setState] = useState({
    loading: false,
    coords: null,
    error: null,
    errorCode: null,
  });
  const requestId = useRef(0);
  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  const request = useCallback(() => {
    const id = ++requestId.current;
    const update = (next) => {
      if (id === requestId.current) setState(next);
    };
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      update({
        loading: false,
        coords: null,
        error: 'Geolocation not supported',
        errorCode: 'unsupported',
      });
      return;
    }
    update((s) => ({ ...s, loading: true, error: null, errorCode: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        update({
          loading: false,
          coords: { lng: pos.coords.longitude, lat: pos.coords.latitude },
          error: null,
          errorCode: null,
        }),
      (err) =>
        update({
          loading: false,
          coords: null,
          // Most users see this as "you denied location" — keep the wording
          // soft; the location chooser offers search instead.
          error: err?.message || 'Could not get your location',
          errorCode: err?.code,
        }),
      { timeout: 8000, maximumAge: 60000, enableHighAccuracy: false },
    );
  }, []);

  return { ...state, request };
};

export default useGeolocation;
