import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import EventRow from './EventRow';
import { useUserPlans } from '../../api/groups';

/**
 * "Plans" on a profile (Phase 11): the upcoming events someone is in. Signed-in viewers only
 * (like "who's going"); the person can hide them in Settings; blocks are handled by the server.
 */
const ProfilePlans = ({ username }) => {
  const navigate = useNavigate();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const self = useSelector((s) => s.auth.user?.username === username);
  const { data } = useUserPlans(username, { enabled: signedIn });

  if (!signedIn || !data?.visible) return null;
  const items = data.items || [];
  if (!items.length && !self) return null;

  return (
    <section className="card-soft profile-plans" aria-labelledby="plans-title">
      <h2 id="plans-title" className="text-base font-semibold text-slate-800">
        {self ? 'Your plans' : 'Plans'}
      </h2>
      {self && data.hidden && (
        <p className="profile-plans-note">
          Only you can see these. <Link to="/me/settings">Show them on your profile</Link>
        </p>
      )}
      {items.length ? (
        items.map((e) => (
          <EventRow
            key={e._id}
            event={e}
            onOpen={() =>
              navigate(`/e/${encodeURIComponent(e._id)}?mode=events`, {
                state: { backTo: 'profile' },
              })
            }
          />
        ))
      ) : (
        <p className="profile-plans-note">
          Nothing yet. Tap “I’m in” on an event and it shows up here.
        </p>
      )}
    </section>
  );
};

export default ProfilePlans;
