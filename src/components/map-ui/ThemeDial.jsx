import { THEME_DIAL } from '../../theme/copy';

/**
 * Theme override. Top-right. ✨ follows Delhi time; the rest pin a theme.
 * Real buttons with aria-pressed so the active mode is announced, not just coloured.
 */
const ThemeDial = ({ mode, onChange }) => (
  <nav className="map-dial sticker-surface" aria-label="Theme">
    {THEME_DIAL.map(({ mode: m, emoji, label }) => (
      <button
        key={m}
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={mode === m}
        onClick={() => onChange(m)}
      >
        {emoji}
      </button>
    ))}
  </nav>
);

export default ThemeDial;
