import { GLOBE_TOKENS } from '../theme/globeTokens';

// buildCountriesProps returns props for TWO globe layers spread as one object:
//
//   1. polygonsData  — solid flat fill for continents + subtle country borders.
//   2. hexPolygonsData — semi-transparent hex texture overlay that sits a few
//      metres above the flat fill, creating the "faceted low-poly" look.
//
// Both layers are driven by the same `features` array (module-level, stable).
// hexPolygonGeoJsonGeometry extracts the GeoJSON Geometry from each Feature so
// react-globe.gl's H3 tiler receives the correct shape object.
export const buildCountriesProps = (features) => ({
  // ── Flat continent fill ─────────────────────────────────────────────────
  polygonsData:        features,
  polygonCapColor:     () => GLOBE_TOKENS.continentColor,
  polygonSideColor:    () => GLOBE_TOKENS.continentSideColor,
  polygonStrokeColor:  () => GLOBE_TOKENS.continentStrokeColor,
  polygonAltitude:     GLOBE_TOKENS.continentAltitude,

  // ── Hex texture overlay ─────────────────────────────────────────────────
  hexPolygonsData:           features,
  hexPolygonGeoJsonGeometry: (d) => d.geometry,  // features → geometry
  hexPolygonColor:           () => GLOBE_TOKENS.hexColor,
  hexPolygonAltitude:        GLOBE_TOKENS.hexAltitude,
  hexPolygonResolution:      GLOBE_TOKENS.hexResolution,
  hexPolygonMargin:          GLOBE_TOKENS.hexMargin,
});
