import { X } from 'lucide-react';
import track, { EVENTS } from '../../analytics/track';
import { markTipsSeen } from './tips';

/** One line above the People bar, the first time (Phase 56: it was a three-page tour). */
const GlobeTips = ({ onDone }) => {
  const close = () => {
    markTipsSeen();
    track(EVENTS.TIPS_DONE, { skipped: false });
    onDone();
  };
  return (
    <p className="globe-tip surf" role="status">
      Each sign is what that area loves. Tap one, or tap a dot.
      <button type="button" aria-label="Close this tip" onClick={close}>
        <X size={16} aria-hidden="true" />
      </button>
    </p>
  );
};

export default GlobeTips;
