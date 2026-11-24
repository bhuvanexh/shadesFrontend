import mapboxgl from 'mapbox-gl';

// "Coming soon" hint for globe cities that aren't live (Phase 10, owner): their name is faded on
// the map; hovering shows "Mumbai · coming soon", and a tap (phones have no hover) shows it for
// 2 seconds. One reused popup, no React state.

const TAP_MS = 2000;

export const createCityHint = (map) => {
  const popup = new mapboxgl.Popup({
    closeButton: false,
    closeOnClick: false,
    className: 'soon-pop',
    anchor: 'bottom',
    offset: 10,
    maxWidth: '240px',
  });
  let shown = null; // feature name currently shown
  let tapTimer = 0;

  const show = (feature) => {
    const { name, hint } = feature.properties;
    if (shown !== name) {
      popup.setLngLat(feature.geometry.coordinates).setText(hint).addTo(map);
      shown = name;
    }
  };
  const hide = () => {
    if (!shown) return;
    popup.remove();
    shown = null;
  };

  return {
    /** Pointer moved: a not-live city under it, or null. A tap's hint stays its 2 seconds. */
    hover(feature) {
      if (tapTimer) return;
      if (feature && !feature.properties.live) show(feature);
      else hide();
    },
    tap(feature) {
      window.clearTimeout(tapTimer);
      show(feature);
      tapTimer = window.setTimeout(() => {
        tapTimer = 0;
        hide();
      }, TAP_MS);
    },
    destroy() {
      window.clearTimeout(tapTimer);
      hide();
    },
  };
};

export default createCityHint;
