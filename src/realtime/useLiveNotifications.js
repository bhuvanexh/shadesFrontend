import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationText } from '../api/notifications';
import { updateUser } from '../redux/slices/authSlice';
import { connectSocket, disconnectSocket, onSocket } from './socket';

// Live notifications (spec §10) over the shared socket (realtime/socket.js).
const useLiveNotifications = () => {
  const token = useSelector((state) => state.auth.token);
  const qc = useQueryClient();
  const dispatch = useDispatch();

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
      if (n.type === 'username_changed' && n.data?.username) {
        dispatch(updateUser({ username: n.data.username }));
        qc.invalidateQueries({ queryKey: ['me'] });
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
  }, [token, qc, dispatch]);
};

export default useLiveNotifications;
