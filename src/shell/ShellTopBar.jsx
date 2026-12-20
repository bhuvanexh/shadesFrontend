import { BarChart3, Rewind, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import ClockHud from '../components/map-ui/ClockHud';
import ThemeDial from '../components/map-ui/ThemeDial';
import AccountButton from '../components/map-ui/AccountButton';
import BellButton from './BellButton';
import BaseButton from './BaseButton';
import { OTHER_SHADE, shadeRegistry } from '../shades/registry';
import Soon from '../components/feedback/Soon';

const CHIPS = [
  { id: 'all', name: 'All' },
  ...['music', 'film', 'books'].map((id) => ({ id, name: shadeRegistry[id].name })),
];

/**
 * Top controls (spec §7.1): People | Events, shade chips (Other faded, "Coming soon" on hover/tap), notifications
 * bell, theme override (desktop only; phones switch Day / Night on the account page, Phase 38c)
 * and account.
 */
const ShellTopBar = ({
  mode,
  onMode,
  shade,
  onShade,
  clock,
  theme,
  themeMode,
  onThemeMode,
  onStats,
  statsOpen = false,
  rewindReady = false,
}) => {
  const accent = mode === 'people' ? 'var(--noir-people)' : 'var(--noir-events)';
  return (
    <>
      <section className="shell-top" aria-label="Map controls">
        <div className="shell-top-left">
          <div className="map-clock-slot">
            <ClockHud clock={clock} theme={theme} />
          </div>
          <nav className="shell-mode surf" aria-label="Map mode" data-active={mode}>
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
          {/* Delhi's top picks (Phase 37), right next to People | Events. */}
          <button
            type="button"
            className="shell-icon-btn shell-stats surf"
            aria-label="Delhi’s top picks"
            title="Delhi’s top picks"
            aria-pressed={statsOpen}
            onClick={onStats}
          >
            <BarChart3 size={18} aria-hidden="true" />
          </button>
          {/* Rewind, India year by year (Phase 40): shown once a year is approved. */}
          {rewindReady && (
            <Link
              to="/rewind?from=topbar"
              className="shell-icon-btn shell-rewind surf"
              aria-label="Rewind: India, year by year"
              title="Rewind"
            >
              <Rewind size={18} aria-hidden="true" />
            </Link>
          )}
          {/* Fireflies (Phase 41): send one, see yours, hide them. Phones: in the map buttons. */}
          <Link
            to="/fireflies"
            className="shell-icon-btn shell-fireflies surf"
            aria-label="Fireflies: send or hide them"
            title="Fireflies"
          >
            <Sparkles size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="shell-top-right">
          <ThemeDial mode={themeMode} onChange={onThemeMode} inline />
          <BaseButton />
          <BellButton />
          <AccountButton />
        </div>
      </section>
      {/* Shades describe people; events are social plans with their own kinds (Phase 11). */}
      {mode !== 'events' && (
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
          <Soon
            as="button"
            type="button"
            className="shell-chip"
            aria-label="Other shades, coming soon"
          >
            {OTHER_SHADE.name}
          </Soon>
        </nav>
      )}
    </>
  );
};

export default ShellTopBar;
