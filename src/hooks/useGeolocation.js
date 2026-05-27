import { useCallback, useState } from 'react';

// Thin wrapper around `navigator.geolocation`. The Register page kicks this on
// mount so we can pre-fill the LocationPicker; Settings doesn't need it (we
// already know where the user was). Browser-permission UI lives entirely
// inside the browser — there's nothing here to render.
export const useGeolocation = () => {
  const [state, setState] = useState({ loading: false, coords: null, error: null });

  const request = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setState({ loading: false, coords: null, error: 'Geolocation not supported' });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({
          loading: false,
          coords: { lng: pos.coords.longitude, lat: pos.coords.latitude },
          error: null,
        }),
      (err) =>
        setState({
          loading: false,
          coords: null,
          // Most users see this as "you denied location" — keep the wording
          // soft, the Register page surfaces a "Maybe later" path.
          error: err?.message || 'Could not get your location',
        }),
      { timeout: 8000, maximumAge: 60000, enableHighAccuracy: false },
    );
  }, []);

  return { ...state, request };
};

export default useGeolocation;
