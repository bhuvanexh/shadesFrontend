import { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import { useSelector } from 'react-redux';
import { countriesFeatures } from './geoData';
import { ATMOSPHERE_PROPS } from './layers/atmosphereLayer';
import { buildCountriesProps } from './layers/countriesLayer';
import { buildPointsProps } from './layers/pointsLayer';
import { buildLabelsProps } from './layers/labelsLayer';
import useGlobeViewport from './hooks/useGlobeViewport';
import useClusterShuffle from './hooks/useClusterShuffle';
import useGlobeControls from './hooks/useGlobeControls';
import useFitToUser from './hooks/useFitToUser';
import useWindowSize from '../hooks/useWindowSize';
import { useClusters } from '../api/globe';

const GlobeScene = ({ activeShade, onDotClick }) => {
  const globeRef = useRef();
  const user = useSelector((s) => s.auth.user);
  const { width, height } = useWindowSize();
  const [ready, setReady] = useState(false);

  const { zoom, bbox, onViewportChange } = useGlobeViewport(globeRef);
  const { data: clusters = [] } = useClusters({ shade: activeShade, zoom, bbox });
  const labels = useClusterShuffle(clusters);

  useGlobeControls(globeRef);
  useFitToUser(globeRef, user?.location);

  // After react-globe.gl mounts, push the initial camera state into the
  // viewport hook so the very first clusters query has a bbox.
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const globe = globeRef.current;
    if (!globe || typeof globe.pointOfView !== 'function') return;
    const pov = globe.pointOfView();
    if (pov) onViewportChange(pov);
  }, [ready, onViewportChange]);

  const pointsData = useMemo(
    () =>
      (clusters || []).map((c) => ({
        lat: c.centroid?.lat,
        lng: c.centroid?.lng,
        count: c.count,
        currentLabel: labels[c.id],
        raw: c,
      })),
    [clusters, labels],
  );

  const countryProps = useMemo(() => buildCountriesProps(countriesFeatures), []);
  const pointProps = useMemo(
    () => buildPointsProps({ pointsData, onPointClick: onDotClick }),
    [pointsData, onDotClick],
  );
  const labelProps = useMemo(() => buildLabelsProps({ pointsData }), [pointsData]);

  return (
    <div className="w-full h-full bg-cream-50">
      <Globe
        ref={globeRef}
        width={width}
        height={height}
        globeImageUrl={null}
        showGlobe
        {...ATMOSPHERE_PROPS}
        {...countryProps}
        {...pointProps}
        {...labelProps}
        onZoom={onViewportChange}
      />
    </div>
  );
};

export default GlobeScene;
