import { useCallback, useEffect, useRef, useState } from 'react';
import introConfig from './introConfig';
import './intro.css';
import Soon from '../components/feedback/Soon';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * A timer that stands still while the tab is hidden (spec §17: animations pause in hidden tabs),
 * so nobody comes back to an intro that played to the end without them.
 */
const useVisibleTimer = () => {
  const timers = useRef(new Set());
  useEffect(() => {
    const all = timers.current;
    return () => {
      all.forEach((t) => t.cancel());
      all.clear();
    };
  }, []);
  return useCallback((ms, fn) => {
    let left = ms;
    let started = 0;
    let id = null;
    const run = () => {
      started = Date.now();
      id = window.setTimeout(() => {
        cleanup();
        fn();
      }, left);
    };
    const onVisibility = () => {
      if (document.hidden) {
        window.clearTimeout(id);
        left = Math.max(0, left - (Date.now() - started));
      } else run();
    };
    const timer = {
      cancel: () => {
        window.clearTimeout(id);
        cleanup();
      },
    };
    const cleanup = () => {
      document.removeEventListener('visibilitychange', onVisibility);
      timers.current.delete(timer);
    };
    document.addEventListener('visibilitychange', onVisibility);
    timers.current.add(timer);
    if (!document.hidden) run();
    return timer;
  }, []);
};

/**
 * First-visit intro (spec §16), drawn over the globe so the map loads behind it.
 * hero ("you look lonely." glitching into the Shades line) → pick your shade (multi-select, Skip)
 * → fade into the globe. All copy, art and timing come from introConfig.
 *
 *   onStart — called once on mount (the shell prefetches the map chunk here)
 *   onDone({ picks, skipped }) — called after the fade-out
 */
const IntroOverlay = ({ onStart, onDone }) => {
  const { hero, pick, timing, assets } = introConfig;
  const reduced = useRef(prefersReducedMotion()).current;
  const [step, setStep] = useState('first'); // first → glitch → second → pick → out
  const [picks, setPicks] = useState([]);
  const after = useVisibleTimer();
  const dialogRef = useRef(null);
  const firstChipRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    onStart?.();
    dialogRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  // The hero sequence. With reduced motion the glitch step is skipped (a plain crossfade).
  useEffect(() => {
    if (step === 'first') {
      const t = after(timing.firstLine, () => setStep(reduced ? 'second' : 'glitch'));
      return t.cancel;
    }
    if (step === 'glitch') {
      const t = after(timing.glitch, () => setStep('second'));
      return t.cancel;
    }
    if (step === 'second') {
      const t = after(timing.secondLine, () => setStep('pick'));
      return t.cancel;
    }
    if (step === 'pick') firstChipRef.current?.focus();
    return undefined;
  }, [step, after, timing, reduced]);

  const finish = useCallback(
    (skipped) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setStep('out');
      const result = { picks: skipped ? [] : picks, skipped };
      after(reduced ? 0 : timing.outro, () => onDone?.(result));
    },
    [after, onDone, picks, reduced, timing.outro],
  );

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      finish(true);
    }
  };

  const toggle = (id) =>
    setPicks((current) =>
      current.includes(id) ? current.filter((p) => p !== id) : [...current, id],
    );

  const heroStep = step === 'first' || step === 'glitch' || step === 'second';

  return (
    <div
      ref={dialogRef}
      className={`intro${step === 'out' ? ' is-out' : ''}${reduced ? ' is-reduced' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={introConfig.dialogLabel}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      {assets.hero ? (
        <img className="intro-art" src={assets.hero} alt={assets.heroAlt} aria-hidden="true" />
      ) : null}
      <div className="intro-scan" aria-hidden="true" />

      <div className="intro-stage">
        <div className={`intro-hero${heroStep ? '' : ' is-hidden'}`} aria-live="polite">
          <p
            className={`intro-line intro-first${step === 'first' || step === 'glitch' ? '' : ' is-hidden'}${step === 'glitch' ? ' is-glitching' : ''}`}
            data-text={hero.first}
          >
            {hero.first}
          </p>
          <div
            className={`intro-second${step === 'first' || step === 'glitch' ? ' is-hidden' : ''}`}
          >
            <h1 className="intro-line intro-brand">{hero.second}</h1>
            <p className="intro-tagline">{hero.tagline}</p>
          </div>
        </div>

        {(step === 'pick' || (step === 'out' && !heroStep)) && (
          <section className="intro-pick" aria-labelledby="intro-pick-title">
            <h2 id="intro-pick-title">{pick.title}</h2>
            <p>{pick.subtitle}</p>
            <div className="intro-chips" role="group" aria-label={pick.title}>
              {pick.options.map((option, index) => {
                const on = picks.includes(option.id);
                if (option.soon)
                  return (
                    <Soon
                      key={option.id}
                      as="button"
                      type="button"
                      className={`intro-chip intro-chip-${option.id}`}
                      aria-label={`${option.label}, coming soon`}
                    >
                      {option.label}
                    </Soon>
                  );
                return (
                  <button
                    key={option.id}
                    ref={index === 0 ? firstChipRef : undefined}
                    type="button"
                    className={`intro-chip intro-chip-${option.id}${on ? ' is-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(option.id)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <div className="intro-actions">
              <button
                type="button"
                className="intro-go"
                disabled={!picks.length}
                onClick={() => finish(false)}
              >
                {pick.continueLabel}
              </button>
              <button type="button" className="intro-skip-pick" onClick={() => finish(true)}>
                {pick.skipLabel}
              </button>
            </div>
          </section>
        )}
      </div>

      {heroStep && (
        <button type="button" className="intro-skip" onClick={() => finish(true)}>
          {introConfig.skipIntroLabel}
        </button>
      )}
    </div>
  );
};

export default IntroOverlay;
