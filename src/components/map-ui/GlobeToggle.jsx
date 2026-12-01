/**
 * One round button (top right). `level` comes from the live map zoom, so the icon stays right even
 * after a manual pinch-zoom:
 *   close  zoomed in past the NCR view → 🌍 steps back out to the NCR view (the one 📍 flies to)
 *   ncr    the NCR view               → 🌍 zooms out to the world
 *   world  the globe                  → 📍 back to Delhi
 */
const STEPS = {
  close: { label: 'Zoom out to Delhi NCR', act: 'onToDelhi', icon: '🌍' },
  ncr: { label: 'Zoom out to the world', act: 'onToWorld', icon: '🌍' },
  world: { label: 'Back to Delhi', act: 'onToDelhi', icon: '📍' },
};

const GlobeToggle = ({ level = 'ncr', ...handlers }) => {
  const { label, act, icon } = STEPS[level] || STEPS.ncr;

  return (
    <button
      type="button"
      className="map-globe-btn surf"
      data-level={level}
      aria-label={label}
      title={label}
      onClick={handlers[act]}
    >
      {icon}
    </button>
  );
};

export default GlobeToggle;
