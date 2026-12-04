import { useState } from 'react';
import { X } from 'lucide-react';
import track, { EVENTS } from '../../analytics/track';

import { TIPS, markTipsSeen } from './tips';

const GlobeTips = ({ onDone }) => {
  const [step, setStep] = useState(0);
  const tip = TIPS[step];
  const last = step === TIPS.length - 1;
  const finish = (skipped) => {
    markTipsSeen();
    track(EVENTS.TIPS_DONE, { skipped });
    onDone();
  };
  return (
    <aside
      className="globe-tip surf"
      role="dialog"
      aria-label="Tips for the globe"
      aria-live="polite"
    >
      <div className="globe-tip-head">
        <span className="globe-tip-step">
          tip {step + 1} / {TIPS.length}
        </span>
        <button
          type="button"
          className="globe-tip-close"
          aria-label="Skip the tips"
          onClick={() => finish(true)}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="globe-tip-title">{tip.title}</p>
      <p className="globe-tip-text">{tip.text}</p>
      <div className="globe-tip-foot">
        <span className="globe-tip-dots" aria-hidden="true">
          {TIPS.map((t, i) => (
            <span key={t.title} data-on={i === step || undefined} />
          ))}
        </span>
        <button
          type="button"
          className="globe-tip-next"
          onClick={() => (last ? finish(false) : setStep((s) => s + 1))}
        >
          {last ? 'Got it' : 'Next'}
        </button>
      </div>
    </aside>
  );
};

export default GlobeTips;
