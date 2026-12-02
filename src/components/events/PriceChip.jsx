import { useEffect, useRef, useState } from 'react';
import { PRICE_CHIP_MAX, trimPrice } from '../../events/format';

// The price on an event card. Short text is a plain chip; long text ("Monthly pass ₹399 · day pass
// ₹150") is trimmed to one line and opens in a small popover on tap (Phase 18).
const PriceChip = ({ text }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const long = text.length > PRICE_CHIP_MAX;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target))
        setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (!long) return <span className="ec-chip">{text}</span>;
  return (
    <span className="ec-chip ec-chip-btn" ref={ref}>
      <button
        type="button"
        className="ec-chip-inner"
        aria-expanded={open}
        aria-label={`Price: ${text}`}
        onClick={() => setOpen((v) => !v)}
      >
        {trimPrice(text)}
      </button>
      {open && (
        <span className="ec-pop" role="status">
          {text}
        </span>
      )}
    </span>
  );
};

export default PriceChip;
