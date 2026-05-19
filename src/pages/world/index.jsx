import { Suspense, lazy, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useMe } from '../../api/users';
import { useMyShades } from '../../api/shades';
import { updateUser } from '../../redux/slices/authSlice';
import { setActiveShade, openProfileDrawer } from '../../redux/slices/uiSlice';
import { firstUnlockedShade } from '../../utils/shadeHelpers';
import Loader from '../../components/feedback/Loader';
import ProfileDrawer from './components/ProfileDrawer';
import ListView from './components/ListView';

const GlobeScene = lazy(() => import('../../globe/GlobeScene.jsx'));
const Map2DScene = lazy(() => import('../../map2d/Map2DScene.jsx'));

const sceneFallback = (
  <div className="min-h-screen flex items-center justify-center">
    <Loader label="Loading the world" />
  </div>
);

const World = () => {
  const dispatch = useDispatch();
  const activeShade = useSelector((s) => s.ui.activeShade);
  const viewMode = useSelector((s) => s.ui.viewMode);

  const { data: me } = useMe();
  const { data: myShades = [] } = useMyShades();

  // Keep Redux user in sync so OnboardingGate sees fresh unlockedShades.
  useEffect(() => {
    if (me) dispatch(updateUser(me));
  }, [me, dispatch]);

  // Pick a sensible active shade if none is set yet (e.g. fresh login).
  useEffect(() => {
    if (activeShade) return;
    const unlocked = myShades.map((s) => s.shade);
    const first = firstUnlockedShade(unlocked) || unlocked[0];
    if (first) dispatch(setActiveShade(first));
  }, [activeShade, myShades, dispatch]);

  const onDotClick = (cluster) => {
    // At max zoom the backend's cluster has count=1 and we have one userId.
    // Until the backend returns userIds in clusters, this is a no-op for clusters
    // and a real action only when explicitly given a userId/username elsewhere
    // (e.g. the list view).
    if (!cluster) return;
    if (cluster.userId) dispatch(openProfileDrawer({ userId: cluster.userId }));
    if (cluster.username) dispatch(openProfileDrawer({ username: cluster.username }));
  };

  return (
    <div className="fixed inset-0 pt-16 bg-cream-50 overflow-hidden">
      <Suspense fallback={sceneFallback}>
        {viewMode === '3d' && <GlobeScene activeShade={activeShade} onDotClick={onDotClick} />}
        {viewMode === '2d' && <Map2DScene activeShade={activeShade} onDotClick={onDotClick} />}
        {viewMode === 'list' && (
          <div className="absolute inset-0 overflow-y-auto scrollbar-soft">
            <ListView shade={activeShade} />
          </div>
        )}
      </Suspense>
      <ProfileDrawer />
    </div>
  );
};

export default World;
