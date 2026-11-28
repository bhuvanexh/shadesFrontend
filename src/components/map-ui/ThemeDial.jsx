import { THEME_DIAL } from '../../theme/copy';

/**
 * Two theme choices: the day lighting, or the night lighting (default) of the one dark palette.
 * Real buttons with aria-pressed so the active mode is announced, not just coloured.
 */
const ThemeDial = ({ mode, onChange, inline = false }) => (
  <nav className={`map-dial surf${inline ? ' theme-dial-inline' : ''}`} aria-label="Theme">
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
