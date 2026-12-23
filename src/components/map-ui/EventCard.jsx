import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, ChevronRight, Heart, MapPin, Navigation, Share2, X } from 'lucide-react';
import { shadeOf } from '../../constants/shadeCatalog';
import { shareLink } from '../../api/share';
import { recurrenceLabel } from '../../events/time';
import TasteLine from '../events/TasteLine';
import SoloLobbyBox from '../events/SoloLobbyBox';
import '../../pages/events/roulette.css';
import Avatar from '../data-display/Avatar';

/**
 * Event detail. PRODUCT.md §4.4.
 * Bottom sheet on mobile, floating card bottom-right on desktop (CSS decides).
 */

import { priceLabel, whenLabel } from '../../events/format';
import PriceChip from '../events/PriceChip';
import { directionsUrl } from '../../events/venue';
import VOICE from '../../theme/voice';

const EventCard = ({
  event,
  onClose,
  onGoing,
  onPeople,
  onSave,
  onMore,
  onSignIn,
  now,
  signedIn = true,
}) => {
  const open = Boolean(event);
  // The address is tucked away until asked for; a new event starts collapsed.
  const [showAddress, setShowAddress] = useState(false);
  useEffect(() => setShowAddress(false), [event?._id]);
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
  const price = event ? priceLabel(event.priceKind, event.priceAmount, event.priceNote) : null;

  // The exact spot, or the name and address when the pin is only the area (Phase 14).
  const directions = directionsUrl(event) || '#';
  const repeats = event?.recurrence ? recurrenceLabel(event.recurrence) : '';
  const going = event?.going || [];
  const goingCount = event?.interestCount || 0;

  // "11:45am" for the live line.
  const startedAt = event
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
        .format(new Date(event.startsAt))
        .toLowerCase()
        .replace(/\s/g, '')
        .replace(':00', '')
    : '';
  const typeName = event?.type?.name || event?.typeName;
  // The venue's own name (what the host typed or the listed place), the area only when there is none.
  const venue = event ? event.venueName || event.area || '' : '';
  const saved = Boolean(event?.isSaved);
  const isIn = Boolean(event?.isInterested);

  // Shareable link (spec §13): /e/<id>, or /e/<id>_<YYYYMMDD> for one date of a weekly event.
  const share = async () => {
    const url = `${window.location.origin}/e/${encodeURIComponent(event.id)}`;
    const how = await shareLink({ title: event.title, text: `${event.title} on Shades`, url });
    if (how === 'copied') toast.success('Link copied. Go interlink');
  };

  return (
    <aside
      className={`map-sheet event-card surf${open ? ' is-open' : ''}`}
      aria-hidden={!open}
      aria-label={event ? `Event: ${event.title}` : 'Event details'}
    >
      {event && (
        <>
          {/* Quiet round icons, top right: save, share, close. */}
          <div className="ec-tools">
            <button
              type="button"
              className={`ec-tool ec-tool--heart${saved ? ' is-on' : ''}`}
              onClick={() => onSave?.(event)}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from saved' : 'Save this event'}
              title={saved ? 'Saved' : 'Save'}
            >
              <Heart size={16} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="ec-tool"
              onClick={share}
              aria-label="Share this event"
              title="Share"
            >
              <Share2 size={16} aria-hidden="true" />
            </button>
            <button type="button" className="ec-tool" onClick={onClose} aria-label="Close">
              <X size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="ec-head">
            <div
              className="ec-emoji"
              style={{ background: event.type?.color || event.typeColor || shade.color }}
              aria-hidden="true"
            >
              {event.type?.emoji || event.typeEmoji || shade.emoji}
            </div>
            <div className="ec-when-block">
              {isLive ? (
                <div className="ec-when ec-when--live">
                  <span className="ec-live">
                    <span className="ec-live-dot" aria-hidden="true" />
                    Live now
                  </span>
                  <span className="ec-since">since {startedAt}</span>
                </div>
              ) : (
                <div className="ec-when">{whenLabel(event.startsAt, now)}</div>
              )}
              {repeats && <div className="ec-repeats">{repeats}</div>}
            </div>
          </div>

          <h2 className="ec-title">{event.title}</h2>
          {venue && (
            <p className="ec-where">
              <MapPin size={14} aria-hidden="true" />
              <span>{venue}</span>
            </p>
          )}
          {event.address && (
            <>
              <button
                type="button"
                className="ec-address-toggle"
                aria-expanded={showAddress}
                onClick={() => setShowAddress((v) => !v)}
              >
                {showAddress ? 'Hide address' : 'Show address'}
              </button>
              {showAddress && <p className="ec-address">{event.address}</p>}
            </>
          )}
          {event.description && <p className="ec-desc">{event.description}</p>}

          {(typeName || price || event.organiserHandle) && (
            <div className="ec-meta">
              {typeName && <span className="ec-chip ec-chip--type">{typeName}</span>}
              {price && <PriceChip text={price} />}
              {event.organiserHandle && <span className="ec-by">by {event.organiserHandle}</span>}
            </div>
          )}

          {/* Who's going (spec §7.4): counts for everyone; faces only for signed-in people,
              never anyone blocked either way (the server leaves them out). */}
          <button
            type="button"
            className="ec-going"
            onClick={() => onPeople?.(event)}
            aria-label={
              !signedIn
                ? 'Log in to see all attendees'
                : goingCount
                  ? `${goingCount} going. See who’s going`
                  : 'Nobody has said they’re going yet'
            }
          >
            {signedIn && going.length > 0 && (
              <span className="map-sheet-faces" aria-hidden="true">
                {going.map((p) => (
                  <Avatar key={p._id} avatarId={p.avatarId} username={p.username} size="xs" />
                ))}
              </span>
            )}
            <span className="ec-going-text">
              {!signedIn
                ? 'Log in to see all attendees' // visitors don't get the count either (Phase 23)
                : goingCount
                  ? `${goingCount} going${going.length ? ` · @${going[0].username}${goingCount > 1 ? ' and others' : ''}` : ''}`
                  : VOICE.empty.going}
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <TasteLine taste={event.taste} />
          <SoloLobbyBox
            key={event.id || event._id}
            event={event}
            signedIn={signedIn}
            onSignIn={onSignIn}
          />

          {/* Two actions: the plan, and the way there. */}
          <div className="ec-actions">
            <button
              type="button"
              className={`ec-btn ec-btn--primary${isIn ? ' is-on' : ''}`}
              onClick={() => onGoing(event)}
              aria-pressed={isIn}
            >
              {isIn && <Check size={16} aria-hidden="true" />}
              {isIn ? 'You’re in' : 'I’m in'}
            </button>
            <a
              className="ec-btn ec-btn--ghost"
              href={directions}
              target="_blank"
              rel="noreferrer noopener"
            >
              <Navigation size={15} aria-hidden="true" />
              Take me there
            </a>
          </div>

          <div className="ec-foot">
            {onMore && (
              <button type="button" className="ec-more" onClick={() => onMore(event)}>
                More details{event.group ? ` · ${event.group.name}` : ''}
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            )}
            {event.sourceUrl && (
              <a
                className="ec-source"
                href={event.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                View post
              </a>
            )}
          </div>
        </>
      )}
    </aside>
  );
};

export default EventCard;
