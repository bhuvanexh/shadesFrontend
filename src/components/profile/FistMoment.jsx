import { useEffect } from 'react';

/**
 * "Fist my bump" moment (spec §9): two fists meet with a burst. With reduced motion the CSS shows
 * a static card instead. Dismisses itself.
 */
const FistMoment = ({ username, onDone }) => {
  useEffect(() => {
    const id = window.setTimeout(onDone, 1900);
    return () => window.clearTimeout(id);
  }, [onDone]);

  return (
    <div className="fist-moment" role="status" aria-live="polite" onClick={onDone}>
      <div className="fist-moment-card">
        <div className="fist-moment-fists" aria-hidden="true">
          <span className="fist fist--left">🤜</span>
          <span className="fist-burst" />
          <span className="fist fist--right">🤛</span>
        </div>
        <p className="fist-moment-title">Bump fisted</p>
        <p className="fist-moment-sub">You and @{username} are connected. Socials unlocked.</p>
      </div>
    </div>
  );
};

export default FistMoment;
