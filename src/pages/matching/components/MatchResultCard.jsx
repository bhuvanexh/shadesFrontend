import { useNavigate } from 'react-router-dom';
import Avatar from '../../../components/data-display/Avatar';
import LocationLabel from '../../../components/data-display/LocationLabel';
import PrimaryButton from '../../../components/buttons/PrimaryButton';
import { useSendConnection } from '../../../api/connections';

const tier = (similarity) => {
  if (typeof similarity !== 'number') return 'Decent match';
  if (similarity >= 0.85) return 'Strong match';
  if (similarity >= 0.65) return 'Good match';
  return 'Decent match';
};

const MatchResultCard = ({ result }) => {
  const navigate = useNavigate();
  const sendConnection = useSendConnection();
  const user = result?.user;
  if (!user) return null;

  return (
    <article className="card-soft-sm flex items-start gap-3">
      <button
        type="button"
        onClick={() => navigate(`/u/${user.username}`)}
        className="shrink-0"
        aria-label={`Open ${user.username}`}
      >
        <Avatar src={user.avatar?.url} username={user.username} size="md" />
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(`/u/${user.username}`)}
            className="font-semibold text-slate-800 truncate hover:underline"
          >
            {user.username}
          </button>
          <span className="pill bg-periwinkle-100 text-periwinkle-700 shrink-0">
            {tier(result.similarity)}
          </span>
        </div>
        <LocationLabel
          locationLabel={user.locationLabel}
          granularity={user.locationGranularity}
        />
        {result.labelPool?.length ? (
          <p className="text-sm text-slate-600 mt-1 truncate">
            {result.labelPool.slice(0, 3).join(' · ')}
          </p>
        ) : null}
      </div>
      <PrimaryButton
        onClick={() => sendConnection.mutate({ toUserId: user._id, note: '' })}
        disabled={sendConnection.isPending}
        className="text-xs py-2 px-4 shrink-0"
      >
        Connect
      </PrimaryButton>
    </article>
  );
};

export default MatchResultCard;
