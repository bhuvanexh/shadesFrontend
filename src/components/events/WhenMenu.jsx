import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { WINDOWS, WINDOW_LABELS } from '../../events/time';

/**
 * "Today (18) ▾" (Plans panel): the chosen window with its count; opens a small menu of all four
 * with their counts. Esc, a click outside, or choosing closes it. Counts are blank until loaded.
 */
const WhenMenu = ({ value, counts, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    // Captured before the panel's own Esc handler, so Esc closes only the menu.
    const key = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        ref.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [open]);

  const label = (w) => `${WINDOW_LABELS[w]}${counts ? ` (${counts[w]})` : ''}`;

  return (
    <div className="plans-when" ref={ref}>
      <button
        type="button"
        className="plans-pill"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {label(value)}
        <ChevronDown size={15} aria-hidden="true" className="plans-pill-caret" />
      </button>
      {open && (
        <ul className="plans-when-menu" role="listbox" aria-label="When">
          {WINDOWS.map((w) => (
            <li key={w} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={value === w}
                className="plans-when-option"
                onClick={() => {
                  onChange(w);
                  setOpen(false);
                }}
              >
                <span>{label(w)}</span>
                {value === w && <Check size={15} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default WhenMenu;
