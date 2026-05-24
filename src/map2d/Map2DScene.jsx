import { useMemo, useRef } from 'react';
import { countriesFeatures } from '../globe/geoData';
import { buildProjection, buildPath } from './projection';
import useMap2DViewport from './hooks/useMap2DViewport';
import useWindowSize from '../hooks/useWindowSize';
import useClusterShuffle from '../globe/hooks/useClusterShuffle';
import { useClusters } from '../api/globe';

const Map2DScene = ({ activeShade, onDotClick }) => {
  const svgRef = useRef(null);
  const gRef = useRef(null);
  const { width, height } = useWindowSize();

  const projection = useMemo(
    () => (width && height ? buildProjection(width, height) : null),
    [width, height],
  );
  const path = useMemo(() => (projection ? buildPath(projection) : null), [projection]);

  const { zoom, bbox } = useMap2DViewport({ svgRef, gRef, projection, width, height });
  const { data: clusters = [] } = useClusters({ shade: activeShade, zoom, bbox });
  const labels = useClusterShuffle(clusters);

  if (!projection || !path) return null;

  return (
    <svg ref={svgRef} width={width} height={height} className="bg-cream-50 w-full h-full">
      <g ref={gRef}>
        <g>
          {countriesFeatures.map((f, i) => (
            <path
              key={f.id || i}
              d={path(f) || ''}
              className="fill-sage-300 stroke-slate-400/30"
              strokeWidth={0.5}
            />
          ))}
        </g>
        <g>
          {clusters.map((c) => {
            const xy = projection([c.centroid?.lng ?? 0, c.centroid?.lat ?? 0]);
            if (!xy) return null;
            const [x, y] = xy;
            const r = 4 + Math.log((c.count || 1) + 1) * 2;
            const label = labels[c.id] || `${c.count}`;
            const sampleUserId = c.sampleUserIds?.[0];
            return (
              <g
                key={c.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => {
                  // 2D map can't programmatically zoom the d3-zoom transform
                  // without exposing the zoom instance, so we just hand the
                  // first sample userId to the world page. Less ideal for
                  // dense clusters than the globe's zoom-in flow, but at
                  // least clicking always does something.
                  if (sampleUserId) onDotClick?.({ userId: sampleUserId });
                }}
              >
                <circle r={r} className="fill-coral-400 opacity-90" />
                <text
                  y={-r - 6}
                  textAnchor="middle"
                  className="fill-slate-800"
                  style={{ fontSize: 11, fontWeight: 500, pointerEvents: 'none' }}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
};

export default Map2DScene;
