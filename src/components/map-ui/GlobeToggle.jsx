import { Earth, MapPin } from 'lucide-react';

/**
 * One round button (top right). `level` comes from the live map zoom, so the icon stays right even
 * after a manual pinch-zoom:
 *   close  zoomed in past the NCR view → steps back out to the NCR view (the one the pin flies to)
 *   ncr    the NCR view               → zooms out to the world
 *   world  the globe                  → a pin: back to Delhi
 */
const STEPS = {
  close: { label: 'Zoom out to Delhi NCR', act: 'onToDelhi', Icon: Earth },
  ncr: { label: 'Zoom out to the world', act: 'onToWorld', Icon: Earth },
  world: { label: 'Back to Delhi', act: 'onToDelhi', Icon: MapPin },
};

const GlobeToggle = ({ level = 'ncr', ...handlers }) => {
  const { label, act, Icon } = STEPS[level] || STEPS.ncr;

  return (
    <button
      type="button"
      className="map-globe-btn surf"
      data-level={level}
      aria-label={label}
      title={label}
      onClick={handlers[act]}
    >
      <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
};

export default GlobeToggle;
