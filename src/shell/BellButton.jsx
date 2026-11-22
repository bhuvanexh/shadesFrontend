import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Bell } from 'lucide-react';
import { useNotifications } from '../api/notifications';

/** The bell (spec §10): unread count, opens the notifications panel. Visitors go to sign-in. */
const BellButton = () => {
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const location = useLocation();
  const { data } = useNotifications({ enabled: signedIn });
  const unread = data?.unread || 0;
  const label = signedIn
    ? `Notifications${unread ? `, ${unread} unread` : ''}`
    : 'Notifications (sign in)';

  return (
    <Link
      to={{ pathname: signedIn ? '/notifications' : '/login', search: location.search }}
      className="shell-icon-btn surf bell-btn"
      aria-label={label}
      title={label}
    >
      <Bell className="w-5 h-5" aria-hidden="true" />
      {unread > 0 && (
        <span className="bell-count" aria-hidden="true">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  );
};

export default BellButton;
