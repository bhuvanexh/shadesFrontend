import { GLOBE_TOKENS } from '../theme/globeTokens';

// backgroundColor drives the THREE.js canvas clear colour (the "space" around
// the globe). rgba(0,0,0,0) is the design intent (transparent — let the cream
// page background show through), but WebGL canvas compositing is fragile and
// can fall back to opaque black on some drivers / browsers.
// Using a solid periwinkle-50 (#F4F5FF) gives a guaranteed soft result and
// matches the pastel aesthetic even when transparency doesn't composite.
export const ATMOSPHERE_PROPS = {
  showAtmosphere: true,
  atmosphereColor: GLOBE_TOKENS.atmosphereColor,
  atmosphereAltitude: GLOBE_TOKENS.atmosphereAltitude,
  backgroundColor: '#F4F5FF', // periwinkle-50 — soft sky background
};
