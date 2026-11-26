import { useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import track, { EVENTS } from '../../analytics/track';
import { usePublicProfile } from '../../api/users';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import ProfileBody from '../../components/data-display/ProfileBody';
import ProfilePlans from '../../components/events/ProfilePlans';

/** /u/:username — a panel over the map (spec §8). Works without an account (preview only). */
const PublicProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { data: profile, isLoading, isError, refetch } = usePublicProfile(username);
  // The first page of a visit means a shared link; otherwise it was opened inside the app.
  const firstPage = useLocation().key === 'default';
  const loaded = Boolean(profile);
  useEffect(() => {
    if (loaded) track(EVENTS.PROFILE_OPENED, { from: firstPage ? 'link' : 'map' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per profile shown
  }, [loaded, username]);

  return (
    <div className="panel-page space-y-4 pt-2">
      {isLoading && <PanelSkeleton label="Loading profile" />}
      {isError && <ErrorState onRetry={refetch} title="Couldn’t find that profile" />}
      {profile && <ProfileBody profile={profile} onClose={() => navigate('/')} />}
      {profile && <ProfilePlans username={profile.username} />}
    </div>
  );
};

export default PublicProfile;
