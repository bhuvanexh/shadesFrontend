import { useCallback, useEffect, useMemo, useRef } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import { useSelector } from 'react-redux';
import { countriesFeatures } from './geoData';
import { GLOBE_TOKENS } from './theme/globeTokens';
import { ATMOSPHERE_PROPS } from './layers/atmosphereLayer';
import { buildCountriesProps } from './layers/countriesLayer';
import { buildPointsProps } from './layers/pointsLayer';
import {
  buildLabelElement,
  updateTextInElement,
  selectTopForLabels,
} from './layers/labelsLayer';
import { buildCountryLabels } from './geoLabels';
import useGlobeViewport from './hooks/useGlobeViewport';
import useClusterShuffle from './hooks/useClusterShuffle';
import useGlobeControls from './hooks/useGlobeControls';
import useFitToUser from './hooks/useFitToUser';
import useWindowSize from '../hooks/useWindowSize';
import { useClusters } from '../api/globe';

// ── Globe sphere material ─────────────────────────────────────────────────────
// Created once at module level — Three.js objects must not be instantiated
// inside React render cycles (they'd leak GPU memory).
const globeMaterial = new THREE.MeshPhongMaterial({
  color:     new THREE.Color(GLOBE_TOKENS.globeColor), // periwinkle-300 ocean
  shininess: 10,
  specular:  new THREE.Color('#D0D4FF'),                // soft blue-white specular
});

// ── Country layer props ───────────────────────────────────────────────────────
// Also module-level: both polygon arrays reference the same stable
// countriesFeatures import so neither layer rebuilds on re-render.
const COUNTRY_PROPS = buildCountriesProps(countriesFeatures);

const GlobeScene = ({ activeShade, onDotClick }) => {
  const globeRef = useRef();
  const user     = useSelector((s) => s.auth.user);
  const { width, height } = useWindowSize();

  const { zoom, bbox, onViewportChange } = useGlobeViewport(globeRef);
  const { data: clusters = [] } = useClusters({ shade: activeShade, zoom, bbox });
  const labels = useClusterShuffle(clusters);

  useGlobeControls(globeRef);
  useFitToUser(globeRef, user?.location);

  // ── Always-current refs ───────────────────────────────────────────────────
  // Refs let stable callbacks (useCallback with []) read fresh values without
  // ever being recreated themselves — prevents react-globe.gl from detecting
  // prop changes and tearing down its internal layers.
  const labelsRef     = useRef({});
  const shadeRef      = useRef(activeShade);
  labelsRef.current   = labels;
  shadeRef.current    = activeShade;

  // ── Points (coral dots) layer ─────────────────────────────────────────────
  const pointsData = useMemo(
    () =>
      (clusters || []).map((c) => ({
        lat:          c.centroid?.lat,
        lng:          c.centroid?.lng,
        count:        c.count,
        currentLabel: labels[c.id],
        raw:          c,
      })),
    [clusters, labels],
  );

  // ── HTML label layer ──────────────────────────────────────────────────────
  //
  // htmlPointsData intentionally omits `labels` from its deps.
  // This keeps htmlElementsData reference-stable during the 8–12 s shuffle
  // cycle, preventing react-globe.gl from tearing down + rebuilding all
  // HTML nodes just to change a text string.
  //
  // Text updates travel through a separate useEffect that mutates
  // existing DOM nodes in-place (see updateTextInElement).
  const htmlPointsData = useMemo(
    () =>
      (clusters || []).map((c) => ({
        lat:   c.centroid?.lat,
        lng:   c.centroid?.lng,
        count: c.count,
        id:    c.id,
        raw:   c,
      })),
    [clusters], // ← labels intentionally excluded
  );

  // id → DOM element map for in-place updates
  const labelRefsMap = useRef(new Map());

  // Wipe the registry when cluster set changes (old elements are removed by
  // the globe; keeping stale entries would leak Map entries).
  useEffect(() => {
    labelRefsMap.current.clear();
  }, [clusters]);

  // In-place text update when shuffle fires — no DOM rebuild, no flicker.
  useEffect(() => {
    for (const [id, text] of Object.entries(labels)) {
      const el = labelRefsMap.current.get(id);
      if (el) updateTextInElement(el, text);
    }
  }, [labels]);

  // Stable element factory — zero deps so react-globe.gl never sees this prop
  // change and never has a reason to destroy existing HTML elements.
  const htmlElementFactory = useCallback((p) => {
    const id          = p?.id;
    const count       = p?.count || 1;
    const shade       = shadeRef.current;
    const accentColor = GLOBE_TOKENS.shadeColors[shade] ?? GLOBE_TOKENS.shadeColors.default;
    // Read the current label text from the ref (always up-to-date).
    const initialText = labelsRef.current[id] || '';

    const el = buildLabelElement({ count, initialText, accentColor });
    if (id != null) labelRefsMap.current.set(id, el);
    return el;
  }, []); // stable

  // ── Country name labels (native 3D text layer) ────────────────────────────
  // Rebuilt only when zoom crosses the HIDE_ABOVE_ZOOM threshold, which is a
  // cheap array-of-plain-objects operation.
  const countryLabels = useMemo(
    () => buildCountryLabels(countriesFeatures, zoom),
    [zoom],
  );

  // ── Click handler ─────────────────────────────────────────────────────────
  const onDotClickRef = useRef(onDotClick);
  onDotClickRef.current = onDotClick;

  const handlePointClick = useCallback((p) => {
    const cluster     = p?.raw || p;
    if (!cluster) return;

    const sampleUserId = cluster.sampleUserIds?.[0];
    const pov          = globeRef.current?.pointOfView?.();
    const currentAlt   = pov?.altitude ?? 2.5;
    const atMaxZoom    = currentAlt < 0.18;

    if ((cluster.count === 1 || atMaxZoom) && sampleUserId) {
      onDotClickRef.current?.({ userId: sampleUserId });
      return;
    }

    if (cluster.centroid && globeRef.current?.pointOfView) {
      globeRef.current.pointOfView(
        {
          lat:      cluster.centroid.lat,
          lng:      cluster.centroid.lng,
          altitude: Math.max(0.1, currentAlt * 0.5),
        },
        900,
      );
    }
  }, []);

  // ── Memoised prop bundles ─────────────────────────────────────────────────
  const pointProps = useMemo(
    () => buildPointsProps({ pointsData, onPointClick: handlePointClick }),
    [pointsData, handlePointClick],
  );

  // htmlAltitude 0.08 (8% of Earth radius ≈ 510 km above surface).
  // Higher than the old 0.04 — labels stay visible when the camera is close,
  // and the fixed-pixel CSS transform handles placement without scaling issues.
  const labelProps = useMemo(
    () => ({
      htmlElementsData:      selectTopForLabels(htmlPointsData),
      htmlAltitude:          0.08,
      htmlElement:           htmlElementFactory,
      htmlTransitionDuration: 0, // disable built-in transition — we animate ourselves
    }),
    [htmlPointsData, htmlElementFactory],
  );

  return (
    <div className="w-full h-full" style={{ background: GLOBE_TOKENS.backgroundColor }}>
      <Globe
        ref={globeRef}
        width={width}
        height={height}
        // ── Sphere ────────────────────────────────────────────────────────
        globeImageUrl={null}
        showGlobe
        globeMaterial={globeMaterial}
        // ── Atmosphere + canvas background ───────────────────────────────
        {...ATMOSPHERE_PROPS}
        // ── Continents (flat fill + hex texture) ─────────────────────────
        {...COUNTRY_PROPS}
        // ── Cluster dots ──────────────────────────────────────────────────
        {...pointProps}
        // ── Cluster label pills ────────────────────────────────────────────
        {...labelProps}
        // ── Country name text labels ───────────────────────────────────────
        labelsData={countryLabels}
        labelLat={(d) => d.lat}
        labelLng={(d) => d.lng}
        labelText={(d) => d.name}
        labelColor={() => GLOBE_TOKENS.countryLabelColor}
        labelSize={GLOBE_TOKENS.countryLabelSize}
        labelAltitude={GLOBE_TOKENS.countryLabelAlt}
        labelResolution={2}
        labelIncludeDot={false}
        onZoom={onViewportChange}
      />
    </div>
  );
};

export default GlobeScene;
