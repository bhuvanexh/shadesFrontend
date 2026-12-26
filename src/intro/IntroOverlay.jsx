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
 *   glitch:  the billboard and the line tear
 *   frame 2: "SHADES can fix that." + tagline
 *   choose:  three signs, Events, People or your room (Skip → Events)
 * The picture never moves aside for the words: they live in the dark below the railing (Phase 56).
 * All copy, art and timing come from introConfig. Scrambled text is painted straight into the DOM
 * (scramble.js); screen readers get the plain lines instead.
 *
 *   onStart — called once on mount (the shell prefetches the map chunk here)
 *   onStill — called when nothing is left to animate but the picker (or it was skipped): heavy work,
 *     like starting the map, can go here without a stutter
 *   onDone({ choice, skipped }) — called after the fade-out; choice is an id from introConfig.choose
 */
const IntroOverlay = ({ onStart, onStill, onDone }) => {
  const { hero, choose, timing, assets } = introConfig;
  const reduced = useRef(prefersReducedMotion()).current;
  const [step, setStep] = useState('first'); // first → glitch → second → choose → out
  const [artLoaded, setArtLoaded] = useState(false);
  const [hot, setHot] = useState(null); // the sign being pointed at: it colours the billboard
  const [leftFrom, setLeftFrom] = useState(null); // the step Skip / a choice was pressed on
  const after = useVisibleTimer();
  const dialogRef = useRef(null);
  const chooseRef = useRef(null);
  const sceneRef = useRef(null);
  const doneRef = useRef(false);
  const leadRef = useRef(null);
  const accentRef = useRef(null);
  const brandRef = useRef(null);

  useEffect(() => {
    onStart?.();
    dialogRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  useEffect(() => {
    if (step === 'choose' || step === 'out') onStill?.();
    if (step !== 'second') return undefined;
    return after(timing.brand + 100, () => onStill?.()).cancel;
  }, [step, after, timing.brand, onStill]);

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
    if (step === 'choose') chooseRef.current?.focus();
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

  // Depth: with a mouse, the man, the railing and the billboard shift by different amounts.
  useEffect(() => {
    if (reduced || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)
      return undefined;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    let raf = 0;
    const step = () => {
      raf = 0;
      at.x += (to.x - at.x) * 0.07;
      at.y += (to.y - at.y) * 0.07;
      sceneRef.current?.style.setProperty('--px', at.x.toFixed(4));
      sceneRef.current?.style.setProperty('--py', at.y.toFixed(4));
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.002) raf = requestAnimationFrame(step);
    };
    const onMove = (e) => {
      to.x = (e.clientX / window.innerWidth) * 2 - 1;
      to.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [reduced]);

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
      <div className="intro-scene" ref={sceneRef} data-hot={hot || undefined} aria-hidden="true">
        <div className="intro-drift">
          <img
            className={`intro-billboard${artLoaded ? ' is-loaded' : ''}`}
            src={assets.billboard}
            alt=""
            decoding="async"
            fetchPriority="high"
            onLoad={() => setArtLoaded(true)}
          />
        </div>
        <div className="intro-hum" />
        <i className="intro-tint is-events" />
        <i className="intro-tint is-people" />
        <i className="intro-tint is-build" />
        <div className="intro-rain is-far" />
        <div className="intro-scan" />
        <div className="intro-floor" />
        <div className="intro-rail" />
        <img className="intro-watcher" src={assets.watcher} alt="" decoding="async" />
        <div className="intro-rain is-near" />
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
            <h2 id="intro-pick-title" ref={chooseRef} tabIndex={-1}>
              {splitHighlight(choose.title, choose.highlight).map((part, i) =>
                part.hot ? <em key={i}>{part.text}</em> : part.text,
              )}
            </h2>
            <ul className="intro-signs">
              {choose.options.map((option, i) => (
                <li key={option.id} style={{ '--i': i }}>
                  <button
                    type="button"
                    className={`intro-sign is-${option.id}`}
                    onClick={() => finish(option.id)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(option.id)}
                    onPointerLeave={() => setHot(null)}
                    onFocus={() => setHot(option.id)}
                    onBlur={() => setHot(null)}
                  >
                    <strong>
                      {option.label}
                      <i lang="ja" aria-hidden="true">
                        {option.kana}
                      </i>
                    </strong>
                    <span>{option.note}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="intro-skip" onClick={() => finish('events', true)}>
              {choose.skipLabel}
            </button>
          </section>
        )}
      </div>

      {heroStep && step !== 'out' && (
        <button
          type="button"
          className="intro-skip is-corner"
          onClick={() => finish('events', true)}
        >
          {introConfig.skipIntroLabel}
        </button>
      )}
    </div>
  );
};

export default IntroOverlay;
