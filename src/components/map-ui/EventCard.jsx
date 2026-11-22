import { useEffect } from 'react';
import { shadeOf } from '../../constants/shadeCatalog';

/**
 * Event detail. PRODUCT.md §4.4.
 * Bottom sheet on mobile, floating card bottom-right on desktop (CSS decides).
 */

/** "Tonight, 9 PM" / "Tomorrow, 6:15 AM" / "Saturday, 10 AM" — all IST. */
const whenLabel = (startsAt, now = new Date()) => {
  const start = new Date(startsAt);

  const dayKey = (d) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);

  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(start)
    .toUpperCase();

  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getTime() + 864e5));
  const key = dayKey(start);

  if (key === today) {
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hour12: false,
      }).format(start),
    );
    return `${hour >= 17 || hour < 5 ? 'Tonight' : 'Today'}, ${time}`;
  }
  if (key === tomorrow) return `Tomorrow, ${time}`;

  const weekday = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
  }).format(start);
  return `${weekday}, ${time}`;
};

const priceLabel = (kind, amount) => {
  if (kind === 'free') return 'Free';
  if (kind === 'paid') return amount > 0 ? `₹${Number(amount).toLocaleString('en-IN')}` : 'Paid';
  return null;
};

const EventCard = ({ event, onClose, onGoing, onPeople, onSave, now }) => {
  const open = Boolean(event);
  const isLive = event && new Date(event.startsAt) <= now && new Date(event.endsAt) > now;

  // Esc closes. Bound at the document so it works wherever focus sits.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Keep the node mounted so the transition can play both ways; aria-hidden and
  // pointer-events (CSS) keep it out of reach when closed.
  const shade = shadeOf(event?.shade);
  const price = event ? priceLabel(event.priceKind, event.priceAmount) : null;

  const directions = event
    ? `https://www.google.com/maps/dir/?api=1&destination=${event.lat},${event.lng}`
    : '#';

  return (
    <aside
      className={`map-sheet surf${open ? ' is-open' : ''}`}
      aria-hidden={!open}
      aria-label={event ? `Event: ${event.title}` : 'Event details'}
    >
      <button type="button" className="map-sheet-x" aria-label="Close" onClick={onClose}>
        ✕
      </button>

      {event && (
        <>
          <div className="map-sheet-top">
            <div
              className="map-sheet-emoji"
              style={{ background: event.type?.color || event.typeColor || shade.color }}
              aria-hidden="true"
            >
              {event.type?.emoji || event.typeEmoji || shade.emoji}
            </div>
            <div>
              <div className="map-sheet-when">
                {isLive
                  ? `Happening now · started ${new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(event.startsAt)).toLowerCase().replace(/\s/g, '').replace(':00', '')}`
                  : whenLabel(event.startsAt, now)}
              </div>
              <div className="map-sheet-where">
                {event.venueName}
                {event.area ? ` · ${event.area}` : ''}
              </div>
            </div>
          </div>

          <h2>{event.title}</h2>
          {event.description && <p>{event.description}</p>}

          <div className="map-sheet-meta">
            {(event.type?.name || event.typeName) && (
              <span className="map-sheet-tag">{event.type?.name || event.typeName}</span>
            )}
            {price && <span className="map-sheet-tag">{price}</span>}
            {event.organiserHandle && (
              <span className="map-sheet-organiser">{event.organiserHandle}</span>
            )}
          </div>

          <div className="map-sheet-row">
            <button
              type="button"
              onClick={() => onGoing(event)}
              aria-pressed={Boolean(event.isInterested)}
            >
              {event.isInterested ? '✓ You’re in' : 'I’m in'}
              {event.interestCount ? ` · ${event.interestCount}` : ''}
            </button>
            <button
              type="button"
              onClick={() => onSave?.(event)}
              aria-pressed={Boolean(event.isSaved)}
            >
              {event.isSaved ? '♥ Saved' : '♡ Save'}
            </button>
            <button type="button" onClick={() => onPeople?.(event)}>
              See people
            </button>
            <a className="map-sheet-go" href={directions} target="_blank" rel="noreferrer noopener">
              Take me there
            </a>
          </div>

          {event.sourceUrl && (
            <a
              className="map-sheet-source"
              href={event.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              View post
            </a>
          )}
        </>
      )}
    </aside>
  );
};

export default EventCard;
