// Apply a lighting palette to an already-built style.
//
// ⚠️  This is the ONLY way a lighting change may reach the map. Rebuilding the style
// (map.setStyle) would drop every overlay, source and marker added on 'load', and flash the
// canvas (AGENT_RULES §5).

import { LAYER_IDS } from './buildStyle';
import { OVERLAY_IDS } from './overlays';

// setPaintProperty throws if the layer is missing, so guard. A missing layer is normal during
// teardown, or before 'load' has finished adding overlays.
const set = (map, layerId, prop, value) => {
  if (map.getLayer(layerId)) map.setPaintProperty(layerId, prop, value);
};

export const paint = (map, p) => {
  if (!map || !p) return;
  // India glows faintly at globe zoom so the launch region reads from orbit.
  const countryOpacity = (strength) => [
    'interpolate',
    ['linear'],
    ['zoom'],
    0,
    strength,
    4,
    strength,
    6.5,
    0,
  ];

  set(map, LAYER_IDS.land, 'background-color', p.land);
  set(map, LAYER_IDS.park, 'fill-color', p.park);
  set(map, LAYER_IDS.water, 'fill-color', p.water);
  set(map, LAYER_IDS.river, 'line-color', p.water);
  set(map, LAYER_IDS.border, 'line-color', p.border);
  set(map, LAYER_IDS.roadMinor, 'line-color', p.roadMinor);
  set(map, LAYER_IDS.roadMajor, 'line-color', p.road);
  set(map, LAYER_IDS.roadMajor, 'line-width', [
    'interpolate',
    ['linear'],
    ['zoom'],
    8,
    0.5,
    12,
    1.6,
    16,
    6,
  ]);
  set(map, LAYER_IDS.roadGlow, 'line-color', p.roadGlow);
  set(map, LAYER_IDS.roadGlow, 'line-opacity', p.roadGlowOpacity);
  set(map, LAYER_IDS.buildings, 'fill-extrusion-color', p.building);

  set(map, OVERLAY_IDS.veil, 'fill-color', p.veil);
  set(map, OVERLAY_IDS.veil, 'fill-opacity', p.veilOp);
  set(map, OVERLAY_IDS.ring, 'line-color', p.ring);
  set(map, OVERLAY_IDS.indiaGlow, 'fill-color', p.ring);
  set(map, OVERLAY_IDS.indiaGlow, 'fill-opacity', countryOpacity(0.08));
  set(map, OVERLAY_IDS.indiaGlowLine, 'line-color', p.ring);
  set(map, OVERLAY_IDS.indiaGlowLine, 'line-opacity', countryOpacity(0.2));
  set(map, OVERLAY_IDS.indiaBorder, 'line-color', p.ring);
  set(map, OVERLAY_IDS.indiaBorder, 'line-opacity', countryOpacity(0.45));
  set(map, OVERLAY_IDS.placeCore, 'text-color', p.place);
  set(map, OVERLAY_IDS.placeCore, 'text-halo-color', p.labelHalo);
  set(map, OVERLAY_IDS.placeMajor, 'text-color', p.place);
  set(map, OVERLAY_IDS.placeMajor, 'text-halo-color', p.labelHalo);
  set(map, OVERLAY_IDS.placeLabels, 'text-color', p.place);
  set(map, OVERLAY_IDS.placeLabels, 'text-halo-color', p.labelHalo);
  set(map, OVERLAY_IDS.cityLabels, 'text-color', p.place);
  set(map, OVERLAY_IDS.cityLabels, 'text-halo-color', p.labelHalo);
  set(map, OVERLAY_IDS.cityDots, 'circle-stroke-color', p.ring);

  // Fog carries the sky and the stars, so it changes the most between lightings. setFog is safe
  // to call before any layer exists.
  map.setFog(p.fog);
};

export default paint;
