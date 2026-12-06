import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../components/data-display/Avatar';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import {
  notificationLink,
  notificationText,
  useMarkRead,
  useNotifications,
} from '../../api/notifications';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

const ago = (iso) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

/** The bell's panel (spec §10). Opening it marks everything read. */
const Notifications = () => {
  const { data, isLoading, isError, refetch } = useNotifications();
  const markRead = useMarkRead();
  const unread = data?.unread || 0;

  useEffect(() => {
    if (unread > 0) markRead.mutate({ all: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mark once per batch of unread
  }, [unread > 0]);

  return (
    <div className="panel-page space-y-4 pt-2">
      <PanelHead
        kana={VOICE.notifications.kana}
        kicker={VOICE.notifications.kicker}
        title={VOICE.notifications.title}
        accent={VOICE.notifications.accent}
      />
      {isLoading && <PanelSkeleton label="Loading notifications" />}
      {isError && <ErrorState onRetry={refetch} />}
      {data && !data.items.length && <p className="conn-empty">{VOICE.empty.pings}</p>}
      <ul className="notif-list">
        {data?.items.map((n) => (
          <li key={n._id} className={n.readAt ? 'notif' : 'notif notif--unread'}>
            <Link to={notificationLink(n)} className="notif-link">
              {n.actor ? (
                <Avatar avatarId={n.actor.avatarId} username={n.actor.username} size="md" />
              ) : (
                <span className="notif-icon" aria-hidden="true">
                  ✊
                </span>
              )}
              <span className="min-w-0">
                <span className="notif-text">{notificationText(n)}</span>
                <span className="notif-time">{ago(n.createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Notifications;
