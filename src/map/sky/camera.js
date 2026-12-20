// Sky mode (Phase 43, spec §7.6): the one map pulls back to the whole Earth, the stars come out,
// and the globe sways slowly over India so India never leaves the screen. Imperative, like the rest
// of map/: React never re-renders for any of this.

export const SKY_CENTER = Object.freeze({ lng: 79, lat: 20 });
/** Degrees either side of India, and how long one sway takes. */
export const SWAY = Object.freeze({ degrees: 24, periodMs: 180_000 });
/**
 * Camera updates per second while swaying. The sway is ~0.3°/s, a fraction of a pixel per update at
 * these zooms, so 8 a second looks continuous and keeps the map from redrawing every frame.
 */
const UPDATES_PER_SECOND = 8;

/**
 * The zoom at which the globe's radius is `radiusPx` on screen. Mapbox draws the globe with a radius
 * of worldSize / 2π, scaled by 1/cos(latitude) so the centre matches Mercator.
 */
export const globeZoom = (radiusPx, lat = SKY_CENTER.lat) =>
  Math.log2((2 * Math.PI * radiusPx * Math.cos((lat * Math.PI) / 180)) / 512);

/** Where the globe sits and how big, for a viewport: lower on phones, so the sky is above it. */
export const skyFraming = (width, height) => {
  const phone = width < 720;
  const radius = phone
    ? Math.min(width * 0.46, height * 0.3)
    : Math.min(height * 0.36, width * 0.3);
  const zoom = Math.min(2.6, Math.max(0.4, globeZoom(radius)));
  const top = Math.round(height * (phone ? 0.2 : 0.08));
  return { zoom, padding: { top, bottom: 0, left: 0, right: 0 } };
};

/** The sway: longitude at time t (ms since the sway began). Starts at the centre, heading east. */
export const swayLng = (t) =>
  SKY_CENTER.lng + SWAY.degrees * Math.sin((2 * Math.PI * t) / SWAY.periodMs);

/**
 * createSkyCamera(map, { spaceFog, restoreFog }) → { enter, leave, reapplyFog, active }
 *   spaceFog()   — the fog to use in the sky (always night, more stars)
 *   restoreFog() — puts the lighting's own fog back
 */
export default function createSkyCamera(map, { spaceFog, restoreFog }) {
  let saved = null;
  let raf = 0;
  let begun = 0;
  let last = 0;
  let on = false;
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (document.hidden || now - last < 1000 / UPDATES_PER_SECOND) return;
    last = now;
    map.jumpTo({ center: [swayLng(now - begun), SKY_CENTER.lat] });
  };
  const startSway = () => {
    if (!on || reduced()) return;
    begun = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const enter = () => {
    if (on) return;
    on = true;
    const c = map.getCenter();
    saved = {
      center: [c.lng, c.lat],
      zoom: map.getZoom(),
      pitch: map.getPitch(),
      bearing: map.getBearing(),
      padding: map.getPadding(),
    };
    map.stop();
    map.setFog(spaceFog());
    const canvas = map.getCanvas();
    const { zoom, padding } = skyFraming(canvas.clientWidth, canvas.clientHeight);
    const camera = {
      center: [SKY_CENTER.lng, SKY_CENTER.lat],
      zoom,
      pitch: 0,
      bearing: 0,
      padding,
    };
    if (reduced()) {
      map.jumpTo(camera);
      return;
    }
    map.flyTo({ ...camera, duration: 2400, curve: 1.4, essential: true });
    map.once('moveend', startSway);
  };

  const leave = () => {
    if (!on) return;
    on = false;
    cancelAnimationFrame(raf);
    map.off('moveend', startSway);
    map.stop();
    restoreFog();
    if (!saved) return;
    const back = { ...saved };
    saved = null;
    if (reduced()) map.jumpTo(back);
    else map.flyTo({ ...back, duration: 2000, curve: 1.4, essential: true });
  };

  return {
    enter,
    leave,
    reapplyFog: () => on && map.setFog(spaceFog()),
    active: () => on,
  };
}
