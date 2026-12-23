import { useCallback, useEffect, useRef, useState } from 'react';
import introConfig from './introConfig';
import './intro.css';
import { createScrambler } from './scramble';
import { splitHighlight } from './introState';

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
 *   frame 1: "you look lost cuh" — decodes in, one quick scramble
 *   glitch:  the frame tears (RGB split, slices, flash)
 *   frame 2: "SHADES can fix that." + tagline
 *   choose:  where to start, Events or People (Skip → Events) → fade into the globe
 * All copy, art and timing come from introConfig. Scrambled text is painted straight into the DOM
 * (scramble.js); screen readers get the plain lines instead.
 *
 *   onStart — called once on mount (the shell prefetches the map chunk here)
 *   onDone({ choice, skipped }) — called after the fade-out; choice is 'events' | 'people' | 'rewind'
 *   available — { rewind: true } shows the options that need it (Phase 40)
 */
const IntroOverlay = ({ onStart, onDone, available = {} }) => {
  const { hero, choose, timing, assets } = introConfig;
  const reduced = useRef(prefersReducedMotion()).current;
  const [step, setStep] = useState('first'); // first → glitch → second → choose → out
  const [artLoaded, setArtLoaded] = useState(false);
  const [leftFrom, setLeftFrom] = useState(null); // the step Skip / a choice was pressed on
  const after = useVisibleTimer();
  const dialogRef = useRef(null);
  const firstOptionRef = useRef(null);
  const doneRef = useRef(false);
  const leadRef = useRef(null);
  const accentRef = useRef(null);
  const brandRef = useRef(null);

  useEffect(() => {
    onStart?.();
    dialogRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  // Frame 1: decode the line, hold, then glitch.
  useEffect(() => {
    if (step !== 'first') return undefined;
    let cancelled = false;
    const timers = [];
    const wait = (ms) =>
      new Promise((resolve) => {
        timers.push(after(ms, resolve));
      });
    const lead = createScrambler(leadRef.current);
    const accent = createScrambler(accentRef.current);

    const run = async () => {
      if (reduced) {
        lead.set(hero.lead);
        accent.set(hero.accent);
        await wait(timing.reducedHold);
        if (!cancelled) setStep('second');
        return;
      }
      // The neon part lands a beat after the lead, so it reads as the punchline.
      await Promise.all([
        lead.play('', hero.lead, timing.decode * 0.7),
        accent.play('', hero.accent, timing.decode),
      ]);
      await wait(timing.hold);
      if (!cancelled) setStep('glitch');
    };
    run();
    return () => {
      cancelled = true;
      timers.forEach((t) => t.cancel());
      lead.stop();
      accent.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per entry into 'first'
  }, [step]);

  // Glitch → frame 2 → picker.
  useEffect(() => {
    if (step === 'glitch') {
      const t = after(timing.glitch, () => setStep('second'));
      return t.cancel;
    }
    if (step === 'second') {
      const brand = createScrambler(brandRef.current);
      if (reduced) brand.set(hero.brand);
      else brand.play('', hero.brand, timing.brand);
      const t = after(timing.secondLine, () => setStep('choose'));
      return () => {
        t.cancel();
        brand.stop();
      };
    }
    if (step === 'choose') firstOptionRef.current?.focus();
    return undefined;
  }, [step, after, timing, reduced, hero.brand]);

  const finish = useCallback(
    (choice, skipped = false) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setLeftFrom(step);
      setStep('out');
      const result = { choice: skipped ? 'events' : choice, skipped };
      after(reduced ? 0 : timing.outro, () => onDone?.(result));
    },
    [after, onDone, reduced, step, timing.outro],
  );

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      finish('events', true);
    }
  };

  // While fading out, keep showing whatever was on screen.
  const shown = step === 'out' ? leftFrom : step;
  const heroStep = shown === 'first' || shown === 'glitch' || shown === 'second';
  const frameOne = shown === 'first' || shown === 'glitch';

  return (
    <div
      ref={dialogRef}
      className={`intro is-step-${step}${reduced ? ' is-reduced' : ''}`}
      style={{ '--intro-glitch': `${timing.glitch}ms` }}
      role="dialog"
      aria-modal="true"
      aria-label={introConfig.dialogLabel}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="intro-backdrop" aria-hidden="true">
        {assets.hero ? (
          <div className="intro-art-drift">
            <img
              className={`intro-art${artLoaded ? ' is-loaded' : ''}`}
              src={assets.hero}
              alt=""
              style={{ objectPosition: assets.focus }}
              decoding="async"
              fetchPriority="high"
              onLoad={() => setArtLoaded(true)}
            />
          </div>
        ) : null}
        <div className="intro-neon" />
        <div className="intro-grade" />
        <div className="intro-rain" />
        <div className="intro-scan" />
        <div className="intro-dim" />
        <div className="intro-flash" />
      </div>

      <div className="intro-stage">
        <div className={`intro-hero${heroStep ? '' : ' is-hidden'}`}>
          {/* Screen readers get the plain lines, not the scramble. */}
          <p className="sr-only" aria-live="polite">
            {frameOne
              ? `${hero.lead} ${hero.accent}`
              : `${hero.brand} ${hero.line} ${hero.tagline}`}
          </p>
          <p className={`intro-first${frameOne ? '' : ' is-hidden'}`} aria-hidden="true">
            {/* Each part holds an invisible copy of its final text, so the line keeps its size
                while the live text decodes. */}
            <span className="intro-part intro-lead">
              <span className="intro-sizer">{hero.lead}</span>
              <span ref={leadRef} className="intro-live" />
            </span>
            <span className="intro-gap"> </span>
            <span className="intro-part intro-word">
              <span className="intro-sizer">{hero.accent}</span>
              <span ref={accentRef} className="intro-live" />
            </span>
          </p>
          <div className={`intro-second${frameOne ? ' is-hidden' : ''}`} aria-hidden="true">
            <p className="intro-brand-line">
              <span ref={brandRef} className="intro-brand" />
              <span className="intro-fix">{hero.line}</span>
            </p>
            {hero.tagline ? <p className="intro-tagline">{hero.tagline}</p> : null}
          </div>
        </div>

        {shown === 'choose' && (
          <section className="intro-pick" aria-labelledby="intro-pick-title">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button type="button" className="intro-sky-pill" onClick={() => finish('sky')}>
                {choose.skyLabel}
                <span className="intro-sky-streak" aria-hidden="true" />
              </button>
              {choose.buildLabel && (
                <button type="button" className="intro-sky-pill" onClick={() => finish('build')}>
                  {choose.buildLabel}
                </button>
              )}
            </div>
            <h2 id="intro-pick-title">
              {splitHighlight(choose.title, choose.highlight).map((part, i) =>
                part.hot ? (
                  <span key={i} className="intro-shade-word">
                    {part.text}
                  </span>
                ) : (
                  part.text
                ),
              )}
            </h2>
            <div className="intro-modes" role="group" aria-label={choose.title}>
              {choose.options
                .filter((option) => !option.requires || available[option.requires])
                .map((option, index) => (
                  <div key={option.id} className={`intro-mode-wrap intro-mode-${option.id}`}>
                    <button
                      ref={index === 0 ? firstOptionRef : undefined}
                      type="button"
                      className="intro-mode"
                      aria-describedby={`intro-note-${option.id}`}
                      onClick={() => finish(option.id)}
                    >
                      <span className="intro-mode-num" aria-hidden="true">
                        0{index + 1}
                      </span>
                      {option.kana && (
                        <span className="intro-mode-kana" aria-hidden="true">
                          {option.kana}
                        </span>
                      )}
                      {option.callout && (
                        <span className="intro-mode-callout" data-text={option.callout}>
                          {option.callout}
                        </span>
                      )}
                      <span className="intro-mode-label" data-text={option.label}>
                        {option.label}
                      </span>
                      <span className="intro-mode-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                    <p id={`intro-note-${option.id}`} className="intro-mode-note">
                      {option.note}
                    </p>
                  </div>
                ))}
            </div>
            <div className="intro-actions">
              <button
                type="button"
                className="intro-skip-pick"
                onClick={() => finish('events', true)}
              >
                {choose.skipLabel}
              </button>
            </div>
          </section>
        )}
      </div>

      {heroStep && step !== 'out' && (
        <button type="button" className="intro-skip" onClick={() => finish('events', true)}>
          {introConfig.skipIntroLabel}
        </button>
      )}
    </div>
  );
};

export default IntroOverlay;
