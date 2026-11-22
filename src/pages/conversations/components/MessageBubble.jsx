import clsx from 'clsx';
import { formatRelativeTime } from '../../../utils/formatters';

const MessageBubble = ({ message, isSelf }) => (
  <div className={clsx('flex group', isSelf ? 'justify-end' : 'justify-start')}>
    <div
      className={clsx(
        'max-w-[75%] rounded-soft-sm px-3 py-2 shadow-soft transition-opacity',
        isSelf
          ? 'bg-coral-400 text-white rounded-br-soft-xs'
          : 'bg-cream-100 text-slate-800 rounded-bl-soft-xs',
        message.pending && 'opacity-60',
      )}
    >
      <p className="text-sm whitespace-pre-wrap break-words">{message.body}</p>
      <p
        className={clsx(
          'text-[10px] mt-1 opacity-0 group-hover:opacity-80 transition-opacity',
          isSelf ? 'text-white' : 'text-slate-400',
        )}
      >
        {message.pending ? 'Sending…' : formatRelativeTime(message.createdAt)}
      </p>
    </div>
  </div>
);

export default MessageBubble;
