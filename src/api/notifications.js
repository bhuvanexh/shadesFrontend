import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

// The bell (spec §10). Live updates arrive over the socket (realtime/socket.js) and refresh these.
export const notificationsApi = {
  list: () => axiosClient.get('/notifications').then((r) => r.data),
  read: (body) => axiosClient.post('/notifications/read', body).then((r) => r.data),
};

export const useNotifications = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    enabled,
    staleTime: 30_000,
  });

export const useMarkRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.read,
    onSuccess: ({ unread }) =>
      qc.setQueryData(['notifications'], (old) =>
        old
          ? {
              ...old,
              unread,
              items: old.items.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })),
            }
          : old,
      ),
  });
};

/** One line per notification type (spec §10). */
export const notificationText = (n) => {
  const who = n.actor ? `@${n.actor.username}` : 'Someone';
  switch (n.type) {
    case 'bump_received':
      return `${who} fist-bumped you${n.data?.note ? `: “${n.data.note}”` : ''}`;
    case 'bump_accepted':
      return `${who} fisted back. You’re interlinked`;
    case 'bump_attempt': {
      const c = n.data?.count || 1;
      return `${c} ${c === 1 ? 'person' : 'people'} wanted to fist-bump you. Save your dot with Google to receive them.`;
    }
    case 'interlinked_result':
      return `${who} took your Interlinked test`;
    case 'quiz_played': // Phase 55: a friend without an account, so a name they typed
      return `${n.data?.name || 'Someone'} got ${n.data?.score}/${n.data?.total} on your quiz`;
    case 'submission_approved':
      return n.data?.title ? `“${n.data.title}” is on the map` : 'Your event is on the map';
    case 'submission_rejected':
      return `“${n.data?.title || 'Your event'}” wasn’t approved${n.data?.reason ? `: ${n.data.reason}` : ''}`;
    case 'submission_new':
      return `${who} submitted ${n.data?.title ? `“${n.data.title}”` : 'an event'} for review`;
    case 'username_changed':
      return `An admin changed your username to @${n.data?.username || 'something new'}`;
    case 'star_caught': {
      const c = n.data?.catches || 1;
      const what = n.data?.title ? `your star “${n.data.title}”` : 'your star';
      return c === 1 ? `Someone caught ${what}` : `${c} people have caught ${what}`;
    }
    case 'firefly_caught': // Phase 41, before fireflies became stars
      return 'Someone caught your firefly';
    default:
      return 'Something new';
  }
};

/** Where tapping a notification goes. */
export const notificationLink = (n) => {
  switch (n.type) {
    case 'bump_received':
      return '/room/people';
    case 'bump_accepted':
      return n.actor ? `/u/${n.actor.username}` : '/room/people';
    case 'bump_attempt':
      return '/room';
    case 'quiz_played':
      return '/quiz';
    case 'submission_approved':
      return n.data?.eventId ? `/e/${n.data.eventId}` : '/?mode=events';
    case 'submission_rejected':
      return '/events/submit'; // lists your submissions with the reason
    case 'submission_new':
      return '/admin?tab=queue';
    case 'username_changed':
      return '/room/settings';
    case 'star_caught':
    case 'firefly_caught':
      return '/sky';
    default:
      return '/';
  }
};
