import { SHADES, EVERYTHING } from '../../constants/shadeCatalog';

/**
 * Shade filter. Bottom-left, scrolls horizontally on narrow screens.
 * Single-select (PRODUCT.md §4.3): 'all' means Everything.
 */
const ShadeChips = ({ active, onChange }) => {
  const chips = [EVERYTHING, ...SHADES];

  return (
    <div className="map-chips" role="toolbar" aria-label="What are you into?">
      {chips.map((s) => (
        <button
          key={s.id}
          type="button"
          className="map-chip sticker-surface"
          aria-pressed={active === s.id}
          onClick={() => onChange(s.id)}
        >
          <span className="e" aria-hidden="true">
            {s.emoji}
          </span>
          {s.name}
        </button>
      ))}
    </div>
  );
};

export default ShadeChips;
