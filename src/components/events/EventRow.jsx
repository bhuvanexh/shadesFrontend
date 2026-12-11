import { Users } from 'lucide-react';
import { clockLabel, isLiveAt, venueLine, whenLabel } from '../../events/format';
import { kmText } from '../../events/nearby';
import GroupMark from './GroupMark';

/**
 * One plan in a list (Plans panel, a venue's list, a group page, someone's plans): the type's
 * emoji, title, when, where, and optionally distance, people going and the organising group.
 */
const EventRow = ({ event, now = new Date(), onOpen, showGroup = true, past = false }) => {
  const live = !past && isLiveAt(event, now);
  const color = event.type?.color || event.typeColor || '#ffb547';
  return (
    <button type="button" className="ev-row" onClick={() => onOpen?.(event)}>
      <span className="ev-row-emoji" style={{ background: color }} aria-hidden="true">
        {event.type?.emoji || event.typeEmoji || '✨'}
      </span>
      <span className="ev-row-text">
        <span className="ev-row-title">{event.title}</span>
        <span className="ev-row-when">
          {live ? (
            <span className="ev-row-live">Live · since {clockLabel(event.startsAt)}</span>
          ) : (
            whenLabel(event.startsAt, now)
          )}
        </span>
        <span className="ev-row-where">
          {venueLine(event)}
          {Number.isFinite(event.km) && <span className="ev-row-km"> · {kmText(event.km)}</span>}
        </span>
        {(showGroup && event.group) || event.interestCount > 0 ? (
          <span className="ev-row-meta">
            {showGroup && event.group && (
              <span className="ev-row-group">
                <GroupMark group={event.group} inline /> {event.group.name}
              </span>
            )}
            {event.interestCount > 0 && (
              <span className="ev-row-going">
                <Users size={12} aria-hidden="true" />
                {event.interestCount} {past ? 'went' : 'going'}
              </span>
            )}
          </span>
        ) : null}
      </span>
    </button>
  );
};

export default EventRow;
