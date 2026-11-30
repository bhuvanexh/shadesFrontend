import { Globe, MapPin } from 'lucide-react';

/**
 * One round button, three stops (Phase 13h): from the Delhi NCR close-up the first tap steps out to
 * the region (northern India), the second to the whole globe, and from the globe it returns to
 * Delhi. `level` comes from the live map zoom ('ncr' | 'region' | 'world'), so the icon stays right
 * after a manual pinch-zoom. Bottom of the right-hand control stack.
 */
const STEPS = {
  ncr: { label: 'Zoom out', act: 'onToRegion', Icon: Globe },
  region: { label: 'Zoom out to the whole globe', act: 'onToWorld', Icon: Globe },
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
      <Icon size={20} aria-hidden="true" />
    </button>
  );
};

export default GlobeToggle;
