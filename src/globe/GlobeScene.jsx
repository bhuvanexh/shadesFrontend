import { useCallback, useMemo, useRef } from 'react';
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

  const { zoom, bbox, onViewportChange } = useGlobeViewport(globeRef);
  const { data: clusters = [] } = useClusters({ shade: activeShade, zoom, bbox });
  const labels = useClusterShuffle(clusters);

  useGlobeControls(globeRef);
  useFitToUser(globeRef, user?.location);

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

  // Stable click handler — required so points/labels props don't churn.
  // Behaviour:
  //   count === 1 (or already at max zoom) → hand a userId to the world page
  //     so it can open the profile drawer.
  //   count > 1                            → zoom the camera in by ~50% so
  //     the cluster breaks apart on the next viewport-driven cluster fetch.
  const onDotClickRef = useRef(onDotClick);
  onDotClickRef.current = onDotClick;
  const handlePointClick = useCallback((p) => {
    const cluster = p?.raw || p;
    if (!cluster) return;
    const sampleUserId = cluster.sampleUserIds?.[0];
    const pov = globeRef.current?.pointOfView?.();
    const currentAlt = pov?.altitude ?? 2.5;
    const atMaxZoom = currentAlt < 0.18;

    if ((cluster.count === 1 || atMaxZoom) && sampleUserId) {
      onDotClickRef.current?.({ userId: sampleUserId });
      return;
    }

    if (cluster.centroid && globeRef.current?.pointOfView) {
      const nextAlt = Math.max(0.1, currentAlt * 0.5);
      globeRef.current.pointOfView(
        { lat: cluster.centroid.lat, lng: cluster.centroid.lng, altitude: nextAlt },
        1000,
      );
    }
  }, []);

  const countryProps = useMemo(() => buildCountriesProps(countriesFeatures), []);
  const pointProps = useMemo(
    () => buildPointsProps({ pointsData, onPointClick: handlePointClick }),
    [pointsData, handlePointClick],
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
