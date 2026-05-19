import clsx from 'clsx';
import Avatar from './Avatar';
import LocationLabel from './LocationLabel';

const UserCard = ({ user, preview, action, onClick, className }) => {
  if (!user) return null;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={clsx(
        'card-soft-sm flex items-center gap-3 text-left w-full',
        onClick && 'hover:shadow-soft-md transition-shadow',
        className,
      )}
    >
      <Avatar src={user.avatar?.url} username={user.username} />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-800 truncate">{user.username}</p>
        <LocationLabel
          locationLabel={user.locationLabel}
          granularity={user.locationGranularity}
          location={user.location}
        />
        {preview && <p className="text-sm text-slate-600 mt-1 truncate">{preview}</p>}
      </div>
      {action && <div className="ml-auto shrink-0">{action}</div>}
    </Wrapper>
  );
};

export default UserCard;
