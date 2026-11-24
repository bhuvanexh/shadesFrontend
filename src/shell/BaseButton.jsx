import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessagesSquare } from 'lucide-react';
import { useFeatureFlag } from '../api/config';
import { getSeenAt, useBaseLatest } from '../api/base';

/** Opens the /b/ chat (Base, spec §12). The dot means messages arrived since you last looked. */
const BaseButton = () => {
  const enabled = useFeatureFlag('baseChat');
  const location = useLocation();
  const open = location.pathname === '/base';
  const { data } = useBaseLatest({ enabled: enabled && !open });
  const [seenAt, setSeenAt] = useState(getSeenAt);
  useEffect(() => {
    if (!open) setSeenAt(getSeenAt());
  }, [open]);
  if (!enabled) return null;
  const unread = Boolean(data?.latestAt) && (!seenAt || new Date(data.latestAt) > new Date(seenAt));
  const label = `/b/ chat${unread && !open ? ', new messages' : ''}`;
  return (
    <Link
      to={{ pathname: '/base', search: location.search }}
      className="shell-icon-btn surf base-btn"
      aria-label={label}
      title={label}
    >
      <MessagesSquare className="w-5 h-5" aria-hidden="true" />
      {unread && !open && <span className="base-dot" aria-hidden="true" />}
    </Link>
  );
};

export default BaseButton;
