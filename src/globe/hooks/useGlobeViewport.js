import { useCallback, useState } from 'react';
import useDebounce from '../../hooks/useDebounce';
import { altitudeToZoom, computeBbox } from '../../utils/globeMath';

// Tracks camera state and produces { zoom, bbox } for the cluster query.
// Debounced 300ms so we don't refetch on every frame during pan/zoom.
export const useGlobeViewport = (globeRef) => {
  const [state, setState] = useState({ zoom: 0, bbox: [-180, -85, 180, 85] });
  const debounced = useDebounce(state, 300);

  const onViewportChange = useCallback((pov) => {
    if (!pov) return;
    const { altitude, lat, lng } = pov;
    const zoom = altitudeToZoom(altitude);
    const bbox = computeBbox(lat, lng, altitude) || [-180, -85, 180, 85];
    setState({ zoom, bbox });
  }, []);

  return {
    zoom: debounced.zoom,
    bbox: debounced.bbox,
    onViewportChange,
    rawZoom: state.zoom,
  };
};

export default useGlobeViewport;
