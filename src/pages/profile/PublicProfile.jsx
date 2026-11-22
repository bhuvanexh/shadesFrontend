import { useParams, useNavigate } from 'react-router-dom';
import { usePublicProfile } from '../../api/users';
import Loader from '../../components/feedback/Loader';
import ErrorState from '../../components/feedback/ErrorState';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import ProfileBody from '../../components/data-display/ProfileBody';

const PublicProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { data: profile, isLoading, isError, refetch } = usePublicProfile(username);

  return (
    <div className="panel-page max-w-2xl mx-auto pt-24 pb-12 px-4 space-y-4">
      <SecondaryButton onClick={() => navigate(-1)} className="text-xs">
        ← Back
      </SecondaryButton>
      {isLoading && (
        <div className="py-12 flex justify-center">
          <Loader />
        </div>
      )}
      {isError && <ErrorState onRetry={refetch} title="Could not find that profile" />}
      {profile && (
        <div className="card-soft">
          <ProfileBody profile={profile} />
        </div>
      )}
    </div>
  );
};

export default PublicProfile;
