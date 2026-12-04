import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { claimTarget, dotChecklist } from './claim';
import { SHADE_NOUN } from '../../map/people/config';
import { useConnections, useOutgoingBumps } from '../../api/fistbumps';
import { nextSearch } from '../useMapUrlState';

/**
 * People mode HUD (spec §7.3): "{n} anons putting Delhi on the map". Visitors get Claim your dot;
 * signed-in people get the "light your dot" checklist (Phase 36: shade → area → first fist bump, or
 * saving the dot with Google for guests) until it's done. Shows the designed empty state when the
 * active shade has no dots.
 */
const PeopleHud = ({ stats, user, shade, visibleCount, loading, error, search, children }) => {
  // Only a Google user with a lit dot is waiting on the bump step: ask the server then.
  const lit = Boolean(user && user.role !== 'guest' && claimTarget(user) === null);
  const outgoing = useOutgoingBumps({ enabled: lit, staleTime: 5 * 60_000 });
  const connections = useConnections({ enabled: lit, staleTime: 5 * 60_000 });
  const bumped = (outgoing.data?.length || 0) > 0 || (connections.data?.length || 0) > 0;
  // While a lit dot's bump step is still loading, show nothing rather than a step that may be done.
  const checking = lit && (outgoing.isPending || connections.isPending);
  const checklist = user && !checking ? dotChecklist(user, { bumped }) : null;
  const claim = user ? null : claimTarget(null);
  const empty = !loading && !error && visibleCount === 0;
  const nextLink = checklist?.next && {
    pathname: checklist.next.to,
    search: checklist.next.search
      ? nextSearch(
          new URLSearchParams(search),
          Object.fromEntries(new URLSearchParams(checklist.next.search)),
        )
      : search,
  };

  return (
    <aside
      className={`people-hud surf${checklist ? ' has-steps' : ''}`}
      aria-label="People on the map"
    >
      {/* The first-run tips sit just above the HUD (Phase 36). */}
      {children}
      {error ? (
        <p className="people-hud-line">People couldn’t load. Check that the backend is running.</p>
      ) : empty ? (
        <div className="people-empty" role="status">
          <h2>
            {shade === 'all' ? 'No dots yet.' : `No ${SHADE_NOUN[shade]} dots yet.`} Be the first.
          </h2>
        </div>
      ) : (
        <p
          className="people-hud-line"
          // Development only: the demo people in the count (DECISIONS), kept out of the line itself.
          title={stats?.demoIncluded ? `dev: includes ${stats.demoIncluded} demo` : undefined}
        >
          <strong className="people-hud-count">{stats?.dotsLit ?? '–'}</strong>{' '}
          {stats?.dotsLit === 1 ? 'anon' : 'anons'} putting Delhi on the map
        </p>
      )}
      {claim && (
        <Link className="people-claim" to={{ pathname: claim.to, search }}>
          {claim.label}
        </Link>
      )}
      {checklist && (
        <div className="dot-steps">
          <ol className="dot-steps-list" aria-label="Light your dot">
            {checklist.steps.map((step) => (
              <li key={step.id} data-done={step.done || undefined}>
                <span className="dot-steps-mark" aria-hidden="true">
                  {step.done ? <Check size={11} strokeWidth={3} /> : null}
                </span>
                {step.label}
                <span className="sr-only">{step.done ? ' (done)' : ' (to do)'}</span>
              </li>
            ))}
          </ol>
          <Link className="people-claim" to={nextLink}>
            {checklist.next.label}
          </Link>
        </div>
      )}
    </aside>
  );
};

export default PeopleHud;
