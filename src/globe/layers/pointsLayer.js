import { GLOBE_TOKENS } from '../theme/globeTokens';

// pointLabel is intentionally left empty — cluster text is rendered by the
// separate htmlElementsData layer (better positioning + richer HTML).
// Keeping it here would show a plain default Three.js tooltip that conflicts
// with the pill labels.
export const buildPointsProps = ({ pointsData, onPointClick }) => ({
  pointsData,
  pointColor:    () => GLOBE_TOKENS.dotColor,
  pointAltitude: 0.012,
  pointRadius:   (p) => GLOBE_TOKENS.clusterDotScale(p?.count || 1),
  pointLabel:    () => '',   // suppress native tooltip; HTML pills handle labels
  // Ease dot size/position changes between cluster sets instead of snapping.
  // Kept in the 200–400ms design band; matches the feel of the rest of the UI.
  pointsTransitionDuration: 300,
  onPointClick:  (p) => onPointClick?.(p?.raw || p),
});
