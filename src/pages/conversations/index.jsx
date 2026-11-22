import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useConversations } from '../../api/messaging';
import Avatar from '../../components/data-display/Avatar';
import Loader from '../../components/feedback/Loader';
import EmptyState from '../../components/feedback/EmptyState';
import ErrorState from '../../components/feedback/ErrorState';
import { formatRelativeTime, truncate } from '../../utils/formatters';
import { MessageCircle } from 'lucide-react';

const Conversations = () => {
  const { data, isLoading, isError, refetch } = useConversations();
  const selfId = useSelector((s) => s.auth.user?._id);
  const items = data || [];

  return (
    <div className="panel-page max-w-2xl mx-auto pt-24 pb-12 px-4 space-y-4">
      <h1 className="text-2xl font-semibold text-slate-800">Conversations</h1>

      {isLoading && (
        <div className="py-12 flex justify-center">
          <Loader />
        </div>
      )}
      {isError && <ErrorState onRetry={refetch} />}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          description="Accepted connections show up here."
        />
      )}

      <ul className="space-y-2">
        {items.map((c) => {
          const other =
            c.otherParticipant || c.participants?.find((p) => String(p._id) !== String(selfId));
          return (
            <li key={c._id}>
              <Link
                to={`/conversations/${c._id}`}
                className="card-soft-sm flex items-center gap-3 hover:shadow-soft-md transition-shadow"
              >
                <Avatar avatarId={other?.avatarId} username={other?.username} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-semibold text-slate-800 truncate">
                      {other?.username || 'unknown'}
                    </p>
                    <span className="text-xs text-slate-400 shrink-0">
                      {formatRelativeTime(c.lastMessageAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 truncate">
                    {c.lastMessage?.body ? truncate(c.lastMessage.body, 80) : 'No messages yet.'}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default Conversations;
