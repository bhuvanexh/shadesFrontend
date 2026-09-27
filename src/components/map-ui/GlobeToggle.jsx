/**
 * One round button that flips between zooming out to the world and returning to
 * Delhi. Bottom-right. `zoomedOut` is derived from the live map zoom, so the icon
 * stays right even after a manual pinch-zoom.
 */
const GlobeToggle = ({ zoomedOut, onToWorld, onToDelhi }) => {
  const label = zoomedOut ? 'Back to Delhi' : 'Zoom out to the world';

  return (
    <button
      type="button"
      className="map-globe-btn sticker-surface"
      aria-label={label}
      title={label}
      onClick={zoomedOut ? onToDelhi : onToWorld}
    >
      {zoomedOut ? '📍' : '🌍'}
    </button>
  );
};

export default GlobeToggle;
