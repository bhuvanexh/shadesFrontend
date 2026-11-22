import { useNavigate, useParams } from 'react-router-dom';
import { usePublicProfile } from '../../api/users';
import Loader from '../../components/feedback/Loader';
import ErrorState from '../../components/feedback/ErrorState';
import ProfileBody from '../../components/data-display/ProfileBody';

/** /u/:username — a panel over the map (spec §8). Works without an account (preview only). */
const PublicProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { data: profile, isLoading, isError, refetch } = usePublicProfile(username);

  return (
    <div className="panel-page space-y-4 pt-2">
      {isLoading && (
        <div className="py-12 flex justify-center">
          <Loader />
        </div>
      )}
      {isError && <ErrorState onRetry={refetch} title="Couldn’t find that profile" />}
      {profile && <ProfileBody profile={profile} onClose={() => navigate('/')} />}
    </div>
  );
};

export default PublicProfile;
