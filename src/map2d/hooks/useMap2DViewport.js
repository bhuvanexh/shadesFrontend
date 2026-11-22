import { useCallback, useEffect, useState } from 'react';
import { select } from 'd3-selection';
import { zoom as d3Zoom } from 'd3-zoom';
import useDebounce from '../../hooks/useDebounce';

// d3 zoom level (k) → integer zoom 0..5 — kept in step with the globe's zoom
// scale so the same backend ZOOM_TO_H3 mapping applies.
const kToZoom = (k) => {
  if (!Number.isFinite(k)) return 0;
  if (k < 1.4) return 0;
  if (k < 2.5) return 1;
  if (k < 4) return 2;
  if (k < 7) return 3;
  if (k < 14) return 4;
  return 5;
};

export const useMap2DViewport = ({ svgRef, gRef, projection, width, height }) => {
  const [state, setState] = useState({ zoom: 0, bbox: [-180, -85, 180, 85] });
  const debounced = useDebounce(state, 300);

  const compute = useCallback(
    (transform) => {
      if (!projection || !width || !height) return;
      const k = transform?.k ?? 1;
      const x = transform?.x ?? 0;
      const y = transform?.y ?? 0;

      const invert = (px, py) => {
        const lnglat = projection.invert([(px - x) / k, (py - y) / k]);
        return lnglat;
      };
      const tl = invert(0, 0);
      const br = invert(width, height);
      if (!tl || !br) return;

      let minLng = Math.max(-180, Math.min(tl[0], br[0]));
      let maxLng = Math.min(180, Math.max(tl[0], br[0]));
      let minLat = Math.max(-85, Math.min(tl[1], br[1]));
      let maxLat = Math.min(85, Math.max(tl[1], br[1]));

      if (maxLng - minLng < 0.1 || maxLat - minLat < 0.1) {
        minLng = -180;
        maxLng = 180;
        minLat = -85;
        maxLat = 85;
      }

      setState({ zoom: kToZoom(k), bbox: [minLng, minLat, maxLng, maxLat] });
    },
    [projection, width, height],
  );

  useEffect(() => {
    if (!svgRef?.current || !gRef?.current) return undefined;
    const svgSel = select(svgRef.current);
    const gSel = select(gRef.current);
    const z = d3Zoom()
      .scaleExtent([1, 16])
      .on('zoom', (e) => {
        gSel.attr('transform', e.transform.toString());
        compute(e.transform);
      });
    svgSel.call(z);
    // seed
    compute({ k: 1, x: 0, y: 0 });
    return () => svgSel.on('.zoom', null);
  }, [svgRef, gRef, compute]);

  return { zoom: debounced.zoom, bbox: debounced.bbox };
};

export default useMap2DViewport;
