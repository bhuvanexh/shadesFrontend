import { useEffect } from 'react';
import toast from 'react-hot-toast';
import { Share2 } from 'lucide-react';
import { shadeOf } from '../../constants/shadeCatalog';
import { shareLink } from '../../api/share';
import { recurrenceLabel } from '../../events/time';
import Avatar from '../data-display/Avatar';

/**
 * Event detail. PRODUCT.md §4.4.
 * Bottom sheet on mobile, floating card bottom-right on desktop (CSS decides).
 */

/** "Tonight, 9 PM" / "Tomorrow, 6:15 AM" / "Saturday, 10 AM" / "Sat 12 Dec, 7 PM" — all IST. */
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

  // Within the coming week the weekday is enough; further out, add the date.
  if (start - now < 6 * 864e5) {
    const weekday = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
    }).format(start);
    return `${weekday}, ${time}`;
  }
  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(start);
  return `${date}, ${time}`;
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
  const repeats = event?.recurrence ? recurrenceLabel(event.recurrence) : '';
  const going = event?.going || [];
  const goingCount = event?.interestCount || 0;

  // Shareable link (spec §13): /e/<id>, or /e/<id>_<YYYYMMDD> for one date of a weekly event.
  const share = async () => {
    const url = `${window.location.origin}/e/${encodeURIComponent(event.id)}`;
    const how = await shareLink({ title: event.title, text: `${event.title} on Shades`, url });
    if (how === 'copied') toast.success('Link copied. Go interlink');
  };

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
              {repeats && <div className="map-sheet-repeats">{repeats}</div>}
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

          {/* Who's going (spec §7.4): counts for everyone; faces only for signed-in people,
              never anyone blocked either way (the server leaves them out). */}
          <button
            type="button"
            className="map-sheet-going"
            onClick={() => onPeople?.(event)}
            aria-label={
              goingCount
                ? `${goingCount} going. See who’s going`
                : 'Nobody has said they’re going yet'
            }
          >
            {going.length > 0 && (
              <span className="map-sheet-faces" aria-hidden="true">
                {going.map((p) => (
                  <Avatar key={p._id} avatarId={p.avatarId} username={p.username} size="xs" />
                ))}
              </span>
            )}
            <span>
              {goingCount
                ? `${goingCount} going${going.length ? ` · @${going[0].username}${goingCount > 1 ? ' and others' : ''}` : ''}`
                : 'Be the first to say you’re in'}
            </span>
          </button>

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
            <button type="button" onClick={share} aria-label="Share this event">
              <Share2 size={15} aria-hidden="true" /> Share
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
