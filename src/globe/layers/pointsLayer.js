import { GLOBE_TOKENS } from '../theme/globeTokens';

export const buildPointsProps = ({ pointsData, onPointClick }) => ({
  pointsData,
  pointColor: () => GLOBE_TOKENS.dotColor,
  pointAltitude: 0.01,
  pointRadius: (p) => GLOBE_TOKENS.clusterDotScale(p?.count || 1),
  pointLabel: (p) => p?.currentLabel || `${p?.count || 1}`,
  onPointClick: (p) => onPointClick?.(p?.raw || p),
});
