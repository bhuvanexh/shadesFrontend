import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';

/**
 * Small sticker-style account affordance, just below the theme dial.
 * "Log in" when logged out; the username's initial when logged in.
 *
 * The map is public, so this is the only auth surface on the home page — there is
 * no TopBar here (that stays on the other routes).
 */
const AccountButton = () => {
  const user = useSelector((s) => s.auth.user);
  const isAuthed = useSelector((s) => s.auth.isAuthenticated);

  if (!isAuthed || !user) {
    return (
      <Link className="map-account sticker-surface" to="/login?next=/">
        Log in
      </Link>
    );
  }

  const initial = (user.username || '?').trim().charAt(0);

  return (
    <Link
      className="map-account sticker-surface"
      to="/me"
      aria-label={`Your profile, ${user.username}`}
    >
      <span className="map-account-initial" aria-hidden="true">
        {initial}
      </span>
      {user.username}
    </Link>
  );
};

export default AccountButton;
