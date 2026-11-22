import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationText } from '../api/notifications';

// Live notifications (spec §10). socket.io-client is loaded only once someone is signed in, so
// visitors never download it. The server authenticates the socket with the same JWT.
const SOCKET_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(
  /\/api\/v1\/?$/,
  '',
);

const useLiveNotifications = () => {
  const token = useSelector((state) => state.auth.token);
  const qc = useQueryClient();

  useEffect(() => {
    if (!token) return undefined;
    let socket;
    let cancelled = false;
    import('socket.io-client').then(({ io }) => {
      if (cancelled) return;
      socket = io(SOCKET_URL, { auth: { token }, transports: ['websocket'] });
      socket.on('notification', (n) => {
        qc.invalidateQueries({ queryKey: ['notifications'] });
        if (n.type.startsWith('bump')) {
          qc.invalidateQueries({ queryKey: ['fistbumps'] });
          qc.invalidateQueries({ queryKey: ['connections'] });
          qc.invalidateQueries({ queryKey: ['public-profile'] });
        }
        toast(notificationText(n), { icon: n.type === 'bump_accepted' ? '🤜' : '✊' });
      });
      socket.on('notifications:unread', ({ unread }) =>
        qc.setQueryData(['notifications'], (old) => (old ? { ...old, unread } : old)),
      );
      socket.on('notifications:changed', () =>
        qc.invalidateQueries({ queryKey: ['notifications'] }),
      );
    });
    return () => {
      cancelled = true;
      socket?.close();
    };
  }, [token, qc]);
};

export default useLiveNotifications;
