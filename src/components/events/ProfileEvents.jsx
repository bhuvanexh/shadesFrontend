import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Lock } from 'lucide-react';
import EventRow from './EventRow';
import { useUserPlans } from '../../api/groups';
import { filledSections, noPlans } from '../../events/profilePlans';

/**
 * The Events half of a profile (Phase 11): what someone is going to, interested in (their saves)
 * and has been to. Signed-in viewers only (like "who's going"); the person can hide all of it in
 * Settings; blocks are handled by the server. Each section hides when empty.
 */
const ProfileEvents = ({ username }) => {
  const navigate = useNavigate();
  const { search } = useLocation();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const self = useSelector((s) => s.auth.user?.username === username);
  const { data, isLoading, isError, refetch } = useUserPlans(username, { enabled: signedIn });

  if (!signedIn) {
    return (
      <p className="profile-events-note">
        <Link to={{ pathname: '/login', search }}>Sign in</Link> to see what @{username} is up to.
      </p>
    );
  }
  if (isLoading) {
    return (
      <div className="profile-events-skeleton" aria-busy="true" aria-label="Loading events">
        {[0, 1, 2].map((i) => (
          <span key={i} />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <p className="profile-events-note">
        Couldn’t load events.{' '}
        <button type="button" className="profile-events-retry" onClick={() => refetch()}>
          Try again
        </button>
      </p>
    );
  }
  if (!data?.visible) {
    return (
      <p className="profile-events-note profile-events-lock">
        <Lock size={14} aria-hidden="true" /> @{username} keeps their events to themselves.
      </p>
    );
  }

  const open = (e) =>
    navigate(`/e/${encodeURIComponent(e._id)}?mode=events`, { state: { backTo: 'profile' } });

  return (
    <div className="profile-events">
      {self && data.hidden && (
        <p className="profile-events-note">
          Only you can see these. <Link to="/room/settings">Show them on your profile</Link>
        </p>
      )}
      {noPlans(data) ? (
        <p className="profile-events-note">
          {self
            ? 'Nothing yet. Tap “I’m in” or save an event and it shows up here.'
            : `Nothing from @${username} yet.`}
        </p>
      ) : (
        filledSections(data).map((section) => (
          <section key={section.key} aria-labelledby={`pe-${section.key}`}>
            <h3 id={`pe-${section.key}`} className="profile-events-title">
              {section.title}
              <span className="profile-events-count">{section.rows.length}</span>
            </h3>
            <div className={section.key === 'past' ? 'profile-events-past' : undefined}>
              {section.rows.map((e) => (
                <EventRow
                  key={e._id}
                  event={e}
                  past={section.key === 'past'}
                  onOpen={() => open(e)}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
};

export default ProfileEvents;
