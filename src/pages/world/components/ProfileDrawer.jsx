import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useState } from 'react';
import { closeProfileDrawer } from '../../../redux/slices/uiSlice';
import { usePublicProfile } from '../../../api/users';
import { useUserShadeAtPoint } from '../../../api/globe';
import useWindowSize from '../../../hooks/useWindowSize';
import SideDrawer from '../../../components/layout/SideDrawer';
import BottomDrawer from '../../../components/layout/BottomDrawer';
import Loader from '../../../components/feedback/Loader';
import ErrorState from '../../../components/feedback/ErrorState';
import ProfileBody from './ProfileBody';

const UsernameResolver = ({ userId, shade, onResolved, onError }) => {
  const { data, isError } = useUserShadeAtPoint({ userId, shade });
  useEffect(() => {
    if (data?.user?.username) onResolved(data.user.username);
    if (isError) onError?.();
  }, [data, isError, onResolved, onError]);
  return (
    <div className="py-12 flex justify-center">
      <Loader label="Loading profile" />
    </div>
  );
};

const ProfileDrawer = () => {
  const dispatch = useDispatch();
  const { open, userId, username } = useSelector((s) => s.ui.profileDrawer);
  const activeShade = useSelector((s) => s.ui.activeShade);
  const { width } = useWindowSize();
  const Drawer = width < 768 ? BottomDrawer : SideDrawer;

  const [resolvedUsername, setResolvedUsername] = useState(username || null);
  useEffect(() => {
    setResolvedUsername(username || null);
  }, [username, userId, open]);

  const { data: profile, isLoading, isError, refetch } = usePublicProfile(resolvedUsername, {
    enabled: !!resolvedUsername && open,
  });

  const close = () => dispatch(closeProfileDrawer());

  return (
    <Drawer open={open} onClose={close} ariaLabel="User profile">
      {!resolvedUsername && userId ? (
        <UsernameResolver
          userId={userId}
          shade={activeShade || 'music'}
          onResolved={setResolvedUsername}
          onError={close}
        />
      ) : isLoading ? (
        <div className="py-12 flex justify-center">
          <Loader label="Loading profile" />
        </div>
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <ProfileBody profile={profile} onClose={close} />
      )}
    </Drawer>
  );
};

export default ProfileDrawer;
