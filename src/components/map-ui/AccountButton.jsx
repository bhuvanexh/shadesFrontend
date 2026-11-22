import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Avatar from '../data-display/Avatar';

/**
 * Small sticker-style account affordance, just below the theme dial.
 * "Sign in" when signed out; the avatar and username when signed in (guests are marked).
 *
 * The map is public, so this is the only auth surface on the home page — there is
 * no TopBar here (that stays on the other routes).
 */
const AccountButton = () => {
  const user = useSelector((s) => s.auth.user);
  const isAuthed = useSelector((s) => s.auth.isAuthenticated);

  if (!isAuthed || !user) {
    return (
      <Link className="map-account surf" to="/login?next=/">
        Sign in
      </Link>
    );
  }

  const isGuest = user.role === 'guest';
  return (
    <Link
      className="map-account surf"
      to="/me"
      aria-label={`Your account, @${user.username}${isGuest ? ' (guest)' : ''}`}
    >
      <Avatar avatarId={user.avatarId} username={user.username} size="xs" />
      <span className="account-name">{user.username}</span>
      {isGuest && <span className="account-name text-[10px] opacity-70">guest</span>}
    </Link>
  );
};

export default AccountButton;
