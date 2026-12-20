import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const position = (id) => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const x = 8 + (h % 8400) / 100;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  return [x, 8 + (h % 8000) / 100];
};
const Constellation = ({ stars, loading, error, onClose, onOpen }) => {
  const dialog = useRef(null);
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !dialog.current) return;
      const buttons = [...dialog.current.querySelectorAll('button:not(:disabled)')];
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
  const points = stars.map((s) => position(s.id));
  return (
    <section
      ref={dialog}
      className="sky-collection"
      role="dialog"
      aria-modal="true"
      aria-labelledby="constellation-title"
    >
      <header>
        <h2 id="constellation-title">Your constellation</h2>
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
      {loading ? (
        <p>Looking for your stars…</p>
      ) : error ? (
        <p>Couldn’t load your constellation.</p>
      ) : !stars.length ? (
        <p>Nothing caught yet. Look up.</p>
      ) : (
        <div className="sky-collection-map">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points.map((p) => p.join(',')).join(' ')} />
          </svg>
          {stars.map((star, i) => (
            <button
              type="button"
              key={star.id}
              className="sky-collection-dot"
              style={{ left: `${points[i][0]}%`, top: `${points[i][1]}%` }}
              onClick={() => onOpen(star)}
              aria-label={star.title}
            >
              <span>{star.title}</span>
            </button>
          ))}
        </div>
      )}
      {stars.length > 0 && (
        <ul className="sr-only">
          {stars.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => onOpen(s)}>
                {s.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
export default Constellation;
