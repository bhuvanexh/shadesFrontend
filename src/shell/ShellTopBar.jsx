import { Bell } from 'lucide-react';
import ClockHud from '../components/map-ui/ClockHud';
import ThemeDial from '../components/map-ui/ThemeDial';
import AccountButton from '../components/map-ui/AccountButton';
import { OTHER_SHADE, shadeRegistry } from '../shades/registry';
import { THEME_DIAL } from '../theme/copy';

const CHIPS = [
  { id: 'all', name: 'All' },
  ...['music', 'film', 'books'].map((id) => ({ id, name: shadeRegistry[id].name })),
];

/**
 * Top controls (spec §7.1): People | Events, shade chips (Other disabled, "soon"), notifications
 * bell (placeholder until Phase 5), theme override and account.
 */
const ShellTopBar = ({ mode, onMode, shade, onShade, clock, theme, themeMode, onThemeMode }) => {
  const accent = mode === 'people' ? 'var(--noir-people)' : 'var(--noir-events)';
  return (
    <>
      <div className="shell-top">
        <div className="shell-top-left">
          <div className="map-clock-slot">
            <ClockHud clock={clock} theme={theme} mode={themeMode} />
          </div>
          <nav className="shell-mode surf" aria-label="Map mode">
            {[
              ['people', 'People'],
              ['events', 'Events'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-mode={id}
                aria-pressed={mode === id}
                onClick={() => mode !== id && onMode(id)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
        <div className="shell-top-right">
          <ThemeDial mode={themeMode} onChange={onThemeMode} inline />
          {(() => {
            // Phones: one button that cycles Auto → Day → Night.
            const i = Math.max(0, THEME_DIAL.findIndex((d) => d.mode === themeMode));
            const current = THEME_DIAL[i];
            const next = THEME_DIAL[(i + 1) % THEME_DIAL.length];
            return (
              <button
                type="button"
                className="theme-cycle shell-icon-btn surf"
                aria-label={`Lighting: ${current.label}. Switch to ${next.label}`}
                title={current.label}
                onClick={() => onThemeMode(next.mode)}
              >
                <span aria-hidden="true">{current.emoji}</span>
              </button>
            );
          })()}
          <span
            className="shell-icon-btn surf"
            role="img"
            aria-disabled="true"
            aria-label="Notifications (coming soon)"
            title="Notifications are coming soon"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
          </span>
          <AccountButton />
        </div>
      </div>
      <nav className="shell-chips surf" aria-label="Shades" style={{ '--chip-accent': accent }}>
        {CHIPS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            className="shell-chip"
            aria-pressed={shade === chip.id}
            onClick={() => shade !== chip.id && onShade(chip.id)}
          >
            {chip.name}
          </button>
        ))}
        <button
          type="button"
          className="shell-chip"
          disabled
          aria-label="Other shades, coming soon"
        >
          {OTHER_SHADE.name}
          <small>soon</small>
        </button>
      </nav>
    </>
  );
};

export default ShellTopBar;
