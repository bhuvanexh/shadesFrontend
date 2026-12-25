import { Link, useLocation } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import useBaseUnread from './useBaseUnread';

/**
 * One way in to everything there is to do (Phase 55): the daily puzzle, your room, the quiz, the
 * weekend picker, shooting stars, Rewind, top picks and /b/. The dot means new messages in /b/.
 */
const ExploreButton = () => {
  const location = useLocation();
  const open = location.pathname === '/explore';
  const { unread } = useBaseUnread();
  return (
    <Link
      to={{ pathname: open ? '/' : '/explore', search: location.search }}
      className="shell-icon-btn shell-explore surf"
      aria-label={`Explore${unread ? ', new messages in /b/' : ''}`}
      aria-current={open ? 'page' : undefined}
    >
      <LayoutGrid size={18} aria-hidden="true" />
      <span className="shell-explore-word">Explore</span>
      {unread && <span className="base-dot" aria-hidden="true" />}
    </Link>
  );
};

export default ExploreButton;
