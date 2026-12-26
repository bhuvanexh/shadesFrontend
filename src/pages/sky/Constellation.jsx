import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, List, Orbit, Sparkles, X } from 'lucide-react';
import { starLinks, starPoint } from './constellationLogic';
import { colorFor } from './meteors';
import StarIcon from './StarIcon';
import { coverFor } from '../../utils/coverSize';

const Constellation = ({ stars, loading, error, onClose, onOpen, onRetry }) => {
  const dialog = useRef(null);
  const [list, setList] = useState(false);
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !dialog.current) return;
      const buttons = [
        ...dialog.current.querySelectorAll('button:not(:disabled):not([tabindex="-1"])'),
      ];
      if (!buttons.length) return;
      if (e.shiftKey && document.activeElement === buttons[0]) {
        e.preventDefault();
        buttons[buttons.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
        e.preventDefault();
        buttons[0].focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const points = stars.map((s) => starPoint(s.id));
  return (
    <section
      ref={dialog}
      className="sky-collection"
      role="dialog"
      aria-modal="true"
      aria-labelledby="constellation-title"
    >
      <header>
        <div>
          <p className="sky-kicker">LITTLE LIGHTS YOU KEPT</p>
          <h2 id="constellation-title">Your constellation</h2>
          <p className="sky-collection-sub">
            {loading
              ? 'Gathering your stars…'
              : stars.length
                ? `${stars.length} ${stars.length === 1 ? 'star' : 'stars'}, each with something to say.`
                : 'A sky that becomes yours, one catch at a time.'}
          </p>
        </div>
        <button
          type="button"
          className="sky-reveal-icon"
          aria-label="Back to the sky"
          title="Back to the sky"
          onClick={onClose}
          autoFocus
        >
          <X />
        </button>
      </header>
      {stars.length > 0 && (
        <button
          type="button"
          className="sky-btn sky-collection-toggle"
          onClick={() => setList((v) => !v)}
          aria-pressed={list}
        >
          {list ? <Orbit size={16} /> : <List size={16} />}
          {list ? 'Star map' : 'See as a list'}
        </button>
      )}
      {loading ? (
        <div className="sky-collection-empty" role="status">
          <Orbit size={36} />
          <p>Looking for your stars…</p>
        </div>
      ) : error ? (
        <div className="sky-collection-empty">
          <Orbit size={36} />
          <p>Couldn’t load your constellation.</p>
          <button type="button" className="sky-btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : !stars.length ? (
        <div className="sky-collection-empty">
          <Sparkles size={42} />
          <p>Nothing caught yet. Look up.</p>
          <button type="button" className="sky-btn" onClick={onClose}>
            Back to the sky <ArrowUpRight size={16} />
          </button>
        </div>
      ) : (
        !list && (
          <div className="sky-collection-map">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {starLinks(points).map(([a, b], i) => (
                <line
                  key={b}
                  x1={points[a].x}
                  y1={points[a].y}
                  x2={points[b].x}
                  y2={points[b].y}
                  style={{
                    '--delay': `${Math.min(i, 12) * 60}ms`,
                    transformOrigin: `${points[a].x}% ${points[a].y}%`,
                  }}
                />
              ))}
            </svg>
            {stars.map((star, i) => (
              <button
                type="button"
                key={star.id}
                className="sky-collection-dot"
                style={{
                  left: `${points[i].x}%`,
                  top: `${points[i].y}%`,
                  '--point': `${points[i].size}px`,
                  '--star-tail': colorFor(star.id).tail,
                }}
                onClick={() => onOpen(star)}
                aria-label={star.title}
              >
                {star.item?.thumbUrl && (
                  <img src={coverFor(star.item.thumbUrl, 96)} alt="" loading="lazy" />
                )}
                <span
                  style={{
                    left: points[i].x > 70 ? 'auto' : undefined,
                    right: points[i].x > 70 ? 0 : undefined,
                    transform: points[i].x > 70 ? 'none' : undefined,
                  }}
                >
                  {star.title}
                </span>
              </button>
            ))}
          </div>
        )
      )}
      {stars.length > 0 && (
        <ul className={list ? 'sky-collection-list' : 'sr-only'} aria-label="Caught stars">
          {stars.map((s) => (
            <li key={s.id}>
              <button type="button" tabIndex={list ? 0 : -1} onClick={() => onOpen(s)}>
                {s.item?.thumbUrl ? (
                  <img src={coverFor(s.item.thumbUrl, 96)} alt="" loading="lazy" />
                ) : (
                  <StarIcon kind={s.item?.kind} />
                )}
                <span>
                  {s.title}
                  <small>
                    {s.item?.subtitle || s.line}
                    {new Date(s.expiresAt) <= new Date() ? ' · burnt out' : ''}
                  </small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
export default Constellation;
