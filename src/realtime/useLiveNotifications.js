import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationText } from '../api/notifications';
import { connectSocket, disconnectSocket, onSocket } from './socket';

// Live notifications (spec §10) over the shared socket (realtime/socket.js).
const useLiveNotifications = () => {
  const token = useSelector((state) => state.auth.token);
  const qc = useQueryClient();

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return undefined;
    }
    connectSocket(token);
    const onNotification = (n) => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      if (n.type.startsWith('bump')) {
        qc.invalidateQueries({ queryKey: ['fistbumps'] });
        qc.invalidateQueries({ queryKey: ['connections'] });
        qc.invalidateQueries({ queryKey: ['public-profile'] });
      }
      toast(notificationText(n), { icon: n.type === 'bump_accepted' ? '🤜' : '✊' });
    };
    const onUnread = ({ unread }) =>
      qc.setQueryData(['notifications'], (old) => (old ? { ...old, unread } : old));
    const onChanged = () => qc.invalidateQueries({ queryKey: ['notifications'] });
    let current = null;
    const unsubscribe = onSocket((s) => {
      current = s;
      s.on('notification', onNotification);
      s.on('notifications:unread', onUnread);
      s.on('notifications:changed', onChanged);
    });
    return () => {
      unsubscribe();
      current?.off('notification', onNotification);
      current?.off('notifications:unread', onUnread);
      current?.off('notifications:changed', onChanged);
    };
  }, [token, qc]);
};

export default useLiveNotifications;
