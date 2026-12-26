import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { step, swipeDirection, tapDirection } from './rewindLogic';
import copy from './rewindCopy';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const HOLD_MS = 220; // a press longer than this pauses instead of tapping
const DEFAULT_MS = 6000;

/**
 * A Wrapped-style story (Phase 40, spec §11.5): full-screen slides, progress bars, tap the right
 * two-thirds for next and the left third for back, swipe sideways, hold to pause, arrow keys,
 * Space and Escape. Each slide is its own poster (background colour + accent) and its elements
 * animate in one after another (CSS in rewind.css, transform and opacity only).
 *
 * Auto-advance runs on the progress bar's CSS animation (no timers per frame): it pauses while
 * held, in hidden tabs and with reduced motion (then the reader taps through).
 *
 *   slides: [{ key, look: [bg, accent], duration?, interactive?, render: ({ active }) => node }]
 *   onClose()         — the X or Escape
 *   onFinish()        — tapped past the last slide (defaults to onClose)
 *   nowPlaying        — a line under the top bar (the song that is on, with its Apple Music link)
 *   startAt           — first slide index
 */
const StoryPlayer = ({
  slides,
  onClose,
  onFinish,
  onSlideChange,
  era,
  soundOn,
  onToggleSound,
  nowPlaying = null,
  startAt = 0,
  label,
}) => {
  const reduced = useRef(prefersReducedMotion()).current;
  const [index, setIndex] = useState(() => Math.min(startAt, Math.max(0, slides.length - 1)));
  const [dir, setDir] = useState(1);
  const [held, setHeld] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const press = useRef(null);
  const rootRef = useRef(null);
  const count = slides.length;
  const slide = slides[index];

  useEffect(() => {
    setIndex((i) => Math.min(i, Math.max(0, count - 1)));
  }, [count]);

  useEffect(() => {
    onSlideChange?.(index, slides[index]);
  }, [index, slides, onSlideChange]);

  const go = useCallback(
    (d) => {
      const r = step(index, count, d);
      if (r.done) {
        (onFinish || onClose)?.();
        return;
      }
      if (r.index !== index) {
        setDir(d);
        setIndex(r.index);
      }
    },
    [index, count, onFinish, onClose],
  );

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onClose?.();
      else if (e.key === ' ') {
        e.preventDefault();
        setUserPaused((p) => !p);
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  // Taps and swipes on the stage (buttons and links inside a slide keep their own clicks).
  const onPointerDown = (e) => {
    if (e.target.closest('button, a, input, select, label')) return;
    press.current = { x: e.clientX, y: e.clientY, t: Date.now(), timer: null };
    press.current.timer = window.setTimeout(() => setHeld(true), HOLD_MS);
  };
  const endPress = (e, cancelled = false) => {
    const p = press.current;
    if (!p) return;
    window.clearTimeout(p.timer);
    press.current = null;
    const wasHold = Date.now() - p.t >= HOLD_MS;
    setHeld(false);
    if (cancelled) return;
    const swipe = swipeDirection(e.clientX - p.x, e.clientY - p.y);
    if (swipe) go(swipe);
    else if (!wasHold) {
      const box = e.currentTarget.getBoundingClientRect();
      go(tapDirection(e.clientX - box.left, box.width));
    }
  };

  if (!slide) return null;
  const [bg, accent] = slide.look || ['#150f1f', '#ff4f96'];
  const auto = !reduced && !slide.interactive;
  const paused = held || userPaused || hidden || !auto;

  return (
    <div
      ref={rootRef}
      className="rw-story"
      role="region"
      aria-roledescription="story"
      aria-label={label}
      tabIndex={-1}
      style={{ '--rw-bg': bg, '--rw-accent': accent }}
      data-era={era || undefined}
      data-held={held || undefined}
    >
      <div className="rw-bars" aria-hidden="true">
        {slides.map((s, i) => (
          <span key={s.key} className="rw-bar">
            <span
              // Re-keyed per visit so the fill restarts when the slide comes back.
              key={i === index ? `${s.key}-${index}-${dir}` : s.key}
              className={`rw-bar-fill ${i < index ? 'is-done' : i === index ? 'is-now' : ''}`}
              style={
                i === index
                  ? {
                      animationDuration: `${slide.duration || DEFAULT_MS}ms`,
                      animationPlayState: paused ? 'paused' : 'running',
                      ...(auto ? null : { animation: 'none', transform: 'scaleX(0.04)' }),
                    }
                  : undefined
              }
              onAnimationEnd={i === index && auto ? () => go(1) : undefined}
            />
          </span>
        ))}
      </div>

      <div className="rw-top">
        <span className="rw-top-label">{copy.brand}</span>
        <div className="rw-top-actions">
          {onToggleSound && (
            <button
              type="button"
              className="rw-icon"
              aria-label={soundOn ? 'Mute era soundtrack' : 'Unmute era soundtrack'}
              aria-pressed={soundOn}
              onClick={onToggleSound}
            >
              {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          )}
          {auto && (
            <button
              type="button"
              className="rw-icon"
              aria-label={userPaused ? copy.play : copy.pause}
              onClick={() => setUserPaused((p) => !p)}
            >
              {userPaused ? <Play size={18} /> : <Pause size={18} />}
            </button>
          )}
          <button type="button" className="rw-icon" aria-label={copy.close} onClick={onClose}>
            <X size={20} />
          </button>
        </div>
      </div>
      {nowPlaying}

      <div
        className="rw-stage"
        onPointerDown={onPointerDown}
        onPointerUp={(e) => endPress(e)}
        onPointerCancel={(e) => endPress(e, true)}
        onPointerLeave={(e) => press.current && endPress(e, true)}
      >
        <div
          key={`${slide.key}-${index}`}
          className={`rw-slide ${dir > 0 ? 'from-next' : 'from-prev'}`}
          aria-live="polite"
        >
          {slide.render({ active: true, paused })}
        </div>
      </div>

      <p className="sr-only">
        {copy.slideOf(index + 1, count)}. {copy.storyHelp}
      </p>
    </div>
  );
};

export default StoryPlayer;
