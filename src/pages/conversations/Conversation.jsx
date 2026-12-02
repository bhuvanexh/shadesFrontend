import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useMessages, useSendMessage, useConversations } from '../../api/messaging';
import Avatar from '../../components/data-display/Avatar';
import Loader from '../../components/feedback/Loader';
import ErrorState from '../../components/feedback/ErrorState';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import MessageBubble from './components/MessageBubble';
import { chatDayLabel, startsNewDay } from '../../events/chatDays';
import MessageComposer from './components/MessageComposer';

const Conversation = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const selfId = useSelector((s) => s.auth.user?._id);

  const { data: convData } = useConversations();
  const conversation = useMemo(
    () => (convData || []).find((c) => String(c._id) === String(id)),
    [convData, id],
  );
  const other =
    conversation?.otherParticipant ||
    conversation?.participants?.find((p) => String(p._id) !== String(selfId));

  const messages = useMessages(id);
  const send = useSendMessage(id);
  const listRef = useRef(null);

  // Server returns newest-first; render oldest-at-top.
  const items = useMemo(() => {
    const raw = messages.data?.items || [];
    return [...raw].reverse();
  }, [messages.data]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [items.length]);

  return (
    <div className="fixed inset-0 pt-16 flex flex-col bg-cream-50">
      <header className="bg-white/80 backdrop-blur-soft px-4 py-3 flex items-center gap-3 border-b border-cream-100">
        <SecondaryButton onClick={() => navigate('/conversations')} className="text-xs py-2 px-3">
          ←
        </SecondaryButton>
        <Avatar avatarId={other?.avatarId} username={other?.username} size="md" />
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 truncate">{other?.username || 'unknown'}</p>
          <p className="text-xs text-slate-400">Polling every 10 seconds</p>
        </div>
      </header>

      <div ref={listRef} className="flex-1 overflow-y-auto scrollbar-soft px-4 py-4 space-y-2">
        {messages.isLoading && (
          <div className="py-8 flex justify-center">
            <Loader />
          </div>
        )}
        {messages.isError && <ErrorState onRetry={messages.refetch} />}
        {!messages.isLoading && items.length === 0 && (
          <p className="text-center text-sm text-slate-400 py-8">Say something first.</p>
        )}
        {items.map((m, i) => (
          <div key={m._id} className="space-y-2">
            {startsNewDay(items, i) && (
              <div className="chat-day" role="separator">
                <span>{chatDayLabel(m.createdAt)}</span>
              </div>
            )}
            <MessageBubble
              message={m}
              isSelf={String(m.senderId) === String(selfId) || m.senderId === selfId}
            />
          </div>
        ))}
      </div>

      <div className="relative">
        <MessageComposer onSend={(body) => send.mutate(body)} disabled={send.isPending} />
      </div>
    </div>
  );
};

export default Conversation;
