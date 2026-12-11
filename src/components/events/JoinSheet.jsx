import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ExternalLink, Globe, Instagram, MapPin, MessageCircle, Navigation, X } from 'lucide-react';
import { priceLabel, whenLabel } from '../../events/format';
import { directionsUrl } from '../../events/venue';
import { joinLinks } from '../../events/joinLinks';
import GroupMark from './GroupMark';

/**
 * "I'm in" (Phase 28, owner): Shades is a catalogue, not the organiser, so tapping I'm in shows
 * where to officially join: the event's own link, the group's Instagram / WhatsApp / website, the
 * details and the way there. Visitors see the same box, with a nudge to log in to mark that they're
 * going.
 */

const ICONS = { primary: ExternalLink, chat: MessageCircle, instagram: Instagram, website: Globe };

const JoinSheet = ({ event, signedIn, onClose, onSignIn, search }) => {
  const doneRef = useRef(null);
  useEffect(() => {
    doneRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!event) return null;
  const links = joinLinks(event);
  const price = priceLabel(event.price?.kind, event.price?.amountInr, event.price?.note);
  const directions = directionsUrl(event);
  // The venue name often already ends with the area ("Demo Social Space · Hauz Khas").
  const place = [
    event.venueName,
    event.area && !event.venueName?.includes(event.area) ? event.area : '',
  ]
    .filter(Boolean)
    .join(' · ');

  // In <body>: the map panels have a transform, which would pin a fixed overlay to the panel.
  return createPortal(
    <div className="join-overlay" role="presentation">
      <div className="join-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="join-sheet" role="dialog" aria-modal="true" aria-labelledby="join-title">
        <button type="button" className="join-x" onClick={onClose} aria-label="Close">
          <X size={18} aria-hidden="true" />
        </button>
        <h2 id="join-title" className="join-title">
          {signedIn ? 'You’re in. Now make it official' : 'How to join this plan'}
        </h2>
        <p className="join-lead">
          Shades is a catalogue: we list what’s on, we don’t run it. To officially join, use the
          links below.
        </p>

        <div className="join-event">
          <strong>{event.title}</strong>
          <span>{whenLabel(event.startsAt)}</span>
          {place && (
            <span className="join-where">
              <MapPin size={13} aria-hidden="true" /> {place}
            </span>
          )}
          {event.address && <span className="join-address">{event.address}</span>}
          {price && <span className="join-price">{price}</span>}
        </div>

        {links.length ? (
          <ul className="join-links">
            {links.map((l) => {
              const Icon = ICONS[l.kind] || ExternalLink;
              return (
                <li key={l.key}>
                  <a
                    className={`join-link${l.kind === 'primary' ? ' is-primary' : ''}`}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span className="join-link-text">
                      <span>{l.label}</span>
                      <small>{l.sub}</small>
                    </span>
                    <ExternalLink size={14} aria-hidden="true" className="join-link-out" />
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="join-none">
            No joining link was given for this plan.
            {event.group && ' Their page may have more.'}
          </p>
        )}

        {event.group && (
          <Link
            className="join-more"
            to={{ pathname: `/g/${event.group.slug}`, search }}
            onClick={onClose}
          >
            More from <GroupMark group={event.group} inline /> {event.group.name}
          </Link>
        )}

        <div className="join-actions">
          {directions && (
            <a
              className="ec-btn ec-btn--ghost"
              href={directions}
              target="_blank"
              rel="noreferrer noopener"
            >
              <Navigation size={15} aria-hidden="true" />
              Take me there
            </a>
          )}
          {!signedIn && (
            <button type="button" className="ec-btn ec-btn--primary" onClick={onSignIn}>
              Log in to mark I’m in
            </button>
          )}
          <button ref={doneRef} type="button" className="ec-btn ec-btn--ghost" onClick={onClose}>
            Done
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
};

export default JoinSheet;
