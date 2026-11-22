import { Link } from 'react-router-dom';
import { claimTarget } from './claim';
import { milestoneText } from '../../map/people/data';
import { SHADE_NOUN } from '../../map/people/config';

/**
 * People mode HUD (spec §7.3): "{n} dots lit in Delhi", the next milestone, and Claim your dot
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
        <p className="people-hud-line">
          <strong className="people-hud-count">{stats?.dotsLit ?? '–'}</strong>{' '}
          {stats?.dotsLit === 1 ? 'dot' : 'dots'} lit in Delhi
          {stats ? <span className="people-hud-next"> · {milestoneText(stats)}</span> : null}
          {stats?.demoIncluded ? (
            <span className="people-hud-dev"> (dev: includes {stats.demoIncluded} demo)</span>
          ) : null}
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
