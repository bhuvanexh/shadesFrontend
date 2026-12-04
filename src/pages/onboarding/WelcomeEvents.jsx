import { useContext, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useEventTypes } from '../../api/events';
import { EventsContext } from '../../shell/events/EventsContext';
import { nextSearch } from '../../shell/useMapUrlState';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import track, { EVENTS } from '../../analytics/track';
import './onboarding.css';

const KINDS_SHOWN = 8;

/**
 * The welcome box for someone who chose Events in the intro (Phase 36): what Shades has for their
 * weekend, with the kinds of plan coming up as chips. A chip opens the globe filtered to that kind.
 * No account needed.
 */
const WelcomeEvents = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const shell = useContext(EventsContext);
  const types = useEventTypes();
  const count = shell?.allEvents?.length || 0;
  const kinds = useMemo(
    () =>
      (types.data || [])
        .filter((t) => t.upcoming > 0)
        .sort((a, b) => b.upcoming - a.upcoming)
        .slice(0, KINDS_SHOWN),
    [types.data],
  );
  useEffect(() => {
    track(EVENTS.WELCOME_SHOWN, { kind: 'events' });
  }, []);

  const toGlobe = (changes = {}) =>
    navigate(
      { pathname: '/', search: nextSearch(params, { mode: 'events', ...changes }) },
      { replace: true },
    );

  return (
    <div className="panel-page onb" style={{ '--shade-accent': 'var(--noir-events)' }}>
      <p className="onb-kicker">
        <span>イベント</span>
        welcome to shades
      </p>
      <h1 className="onb-title">
        your <em>weekend</em>, sorted
      </h1>
      <p className="onb-sub">
        Explore different types of events for your perfect weekend plans: gigs, screenings, book
        clubs, runs and more, all on one map.
      </p>
      {count > 0 && (
        <p className="welcome-count">
          <strong>{count}</strong> {count === 1 ? 'plan' : 'plans'} coming up in Delhi NCR
        </p>
      )}
      {kinds.length > 0 && (
        <>
          <p className="welcome-label">what are you in the mood for?</p>
          <div className="welcome-kinds">
            {kinds.map((kind) => (
              <button
                key={kind._id}
                type="button"
                className="welcome-kind"
                style={kind.color ? { '--kind': kind.color } : undefined}
                onClick={() => toGlobe({ types: String(kind._id) })}
              >
                <span aria-hidden="true">{kind.emoji}</span>
                {kind.name}
                <small>{kind.upcoming}</small>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="welcome-actions">
        <PrimaryButton className="btn-sm w-full" onClick={() => toGlobe()}>
          <CalendarDays className="w-4 h-4" aria-hidden="true" /> Show me the plans
        </PrimaryButton>
        <Link
          className="text-center text-sm text-slate-500 underline underline-offset-4"
          to={{ pathname: '/plans', search: nextSearch(params, { mode: 'events' }) }}
          replace
        >
          or browse the full catalogue
        </Link>
      </div>
    </div>
  );
};

export default WelcomeEvents;
