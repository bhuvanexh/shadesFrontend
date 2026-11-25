import { Link } from 'react-router-dom';
import { claimTarget } from './claim';
import { SHADE_NOUN } from '../../map/people/config';

/**
 * People mode HUD (spec §7.3): "{n} anons putting Delhi on the map" and Claim your dot
 * for anyone without one. Shows the designed empty state when the active shade has no dots.
 */
const PeopleHud = ({ stats, user, shade, visibleCount, loading, error, search }) => {
  const claim = claimTarget(user);
  const empty = !loading && !error && visibleCount === 0;

  return (
    <aside className="people-hud surf" aria-label="People on the map">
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
    </aside>
  );
};

export default PeopleHud;
