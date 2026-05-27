import Avatar from '../../../components/data-display/Avatar';
import LocationLabel from '../../../components/data-display/LocationLabel';
import PrimaryButton from '../../../components/buttons/PrimaryButton';
import SecondaryButton from '../../../components/buttons/SecondaryButton';

const ConnectionRequestCard = ({ request, direction, onAccept, onDecline, onRevoke, loading }) => {
  if (!request) return null;
  const isIncoming = direction === 'incoming';
  const other = isIncoming ? request.fromUserId : request.toUserId;

  return (
    <article className="card-soft-sm flex items-start gap-3">
      <Avatar src={other?.avatar?.url} username={other?.username} size="md" />
      <div className="flex-1 min-w-0 space-y-1">
        <p className="font-semibold text-slate-800 truncate">{other?.username || 'unknown'}</p>
        <LocationLabel placeName={other?.locationPlaceName} />
        {request.note && (
          <p className="text-sm text-slate-600 italic truncate">"{request.note}"</p>
        )}
      </div>
      <div className="flex flex-col gap-2 shrink-0">
        {isIncoming ? (
          <>
            <PrimaryButton
              onClick={() => onAccept?.(request._id)}
              disabled={loading}
              className="text-xs py-2 px-4"
            >
              Accept
            </PrimaryButton>
            <SecondaryButton
              onClick={() => onDecline?.(request._id)}
              disabled={loading}
              className="text-xs py-2 px-4"
            >
              Decline
            </SecondaryButton>
          </>
        ) : (
          <SecondaryButton
            onClick={() => onRevoke?.(request._id)}
            disabled={loading}
            className="text-xs py-2 px-4"
          >
            Revoke
          </SecondaryButton>
        )}
      </div>
    </article>
  );
};

export default ConnectionRequestCard;
