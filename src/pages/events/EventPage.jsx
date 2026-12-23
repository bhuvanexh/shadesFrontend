import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  CalendarPlus,
  Check,
  ChevronRight,
  ExternalLink,
  Heart,
  MapPin,
  Navigation,
  Share2,
} from 'lucide-react';
import TasteLine from '../../components/events/TasteLine';
import SoloLobbyBox from '../../components/events/SoloLobbyBox';
import '../../pages/events/roulette.css';
import Avatar from '../../components/data-display/Avatar';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { eventsApi, useEvent } from '../../api/events';
import { shareLink } from '../../api/share';
import { useEventsShell } from '../../shell/events/EventsContext';
import { clockLabel, isLiveAt, priceLabel, venueLine, whenLabel } from '../../events/format';
import { dayLabel, recurrenceLabel } from '../../events/time';
import { kmText, kmTo } from '../../events/nearby';
import { icsFor, icsName } from '../../events/calendar';
import { directionsUrl } from '../../events/venue';
import VOICE from '../../theme/voice';
import GroupMark from '../../components/events/GroupMark';

const download = (name, content) => {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * The full event (Phase 11): what shared /e/ links open, and "More details" from the small card.
 * A panel over the events globe, which flies to the event, so the place stays in view.
 */
const EventPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const ctx = useEventsShell();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const query = useEvent(id);
  const data = query.data;
  const event = data ? { ...data, id: String(data._id) } : null;
  const [people, setPeople] = useState(null);
  const flown = useRef(null);

  // Point the globe at it once per event.
  useEffect(() => {
    if (event && flown.current !== event.id) {
      flown.current = event.id;
      ctx.flyToEvent(event);
    }
  }, [event, ctx]);

  // With nobody going yet the note goes away by itself.
  useEffect(() => {
    if (!people || people.length) return undefined;
    const timer = window.setTimeout(() => setPeople(null), 1500);
    return () => window.clearTimeout(timer);
  }, [people]);

  if (query.isPending) return <PanelSkeleton rows={6} label="Loading the event" />;
  if (!event)
    return (
      <div className="panel-page event-page">
        <h1 className="event-title">This event isn’t on the map</h1>
        <p className="event-desc">It may have ended or been taken down.</p>
        <Link className="ec-btn ec-btn--primary" to={{ pathname: '/plans', search: ctx.search }}>
          See what’s on
        </Link>
      </div>
    );

  const now = ctx.now;
  const live = isLiveAt(event, now);
  const price = priceLabel(event.price?.kind, event.price?.amountInr, event.price?.note);
  const repeats = event.recurrence ? recurrenceLabel(event.recurrence) : '';
  const isIn = Boolean(event.isInterested);
  const saved = Boolean(event.isSaved);
  const km = ctx.geo.coords ? kmTo(ctx.geo.coords, event.location?.coordinates) : null;
  const shareUrl = `${window.location.origin}/e/${encodeURIComponent(event.id)}`;
  // The exact spot, or the name and address when the pin is only the area (Phase 14).
  const directions = directionsUrl(event);
  const refresh = () => qc.invalidateQueries({ queryKey: ['event', id] });

  const share = async () => {
    const how = await shareLink({
      title: event.title,
      text: `${event.title} on Shades`,
      url: shareUrl,
    });
    if (how === 'copied') toast.success('Link copied. Go interlink');
  };
  const going = async () => {
    await ctx.handleInterest(event);
    refresh();
  };
  const save = async () => {
    await ctx.handleSave(event);
    refresh();
  };
  const seePeople = async () => {
    if (!signedIn) return ctx.signIn();
    try {
      setPeople(await eventsApi.interested(event.id));
    } catch {
      toast.error('Could not load the people yet.');
    }
    return undefined;
  };

  return (
    <article className="panel-page event-page">
      <div className="event-hero" style={{ '--ev-color': event.type?.color || '#ffb547' }}>
        <span className="event-hero-emoji" aria-hidden="true">
          {event.type?.emoji || '✨'}
        </span>
        <div className="event-hero-when">
          {live ? (
            <span className="ec-live">
              <span className="ec-live-dot" aria-hidden="true" />
              Live now
            </span>
          ) : null}
          <span className="event-when">
            {live ? `since ${clockLabel(event.startsAt)}` : whenLabel(event.startsAt, now)}
          </span>
          {repeats && <span className="event-repeats">{repeats}</span>}
        </div>
      </div>

      <p className="ph-kicker" style={{ '--ph-accent': 'var(--noir-events)' }}>
        <span className="ph-kana">{VOICE.event.kana}</span>
        <span>{VOICE.event.kicker}</span>
      </p>
      <h1 className="event-title">{event.title}</h1>
      <p className="event-where">
        <MapPin size={15} aria-hidden="true" />
        <span>{venueLine(event)}</span>
        {Number.isFinite(km) && <span className="event-km"> · {kmText(km)} away</span>}
      </p>
      {event.address && <p className="event-address">{event.address}</p>}

      <div className="event-actions">
        <button
          type="button"
          className={`ec-btn ec-btn--primary${isIn ? ' is-on' : ''}`}
          aria-pressed={isIn}
          onClick={going}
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
          <Navigation size={15} aria-hidden="true" /> Take me there
        </a>
      </div>
      <div className="event-secondary">
        <button type="button" className="event-pill event-pill--share" onClick={share}>
          <Share2 size={15} aria-hidden="true" /> Share
        </button>
        <button
          type="button"
          className={`event-pill${saved ? ' is-on' : ''}`}
          aria-pressed={saved}
          onClick={save}
        >
          <Heart size={15} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          type="button"
          className="event-pill"
          onClick={() => download(icsName(event.title), icsFor(event, { url: shareUrl }))}
        >
          <CalendarPlus size={15} aria-hidden="true" /> Add to calendar
        </button>
      </div>

      {event.group && (
        <button
          type="button"
          className="event-group"
          onClick={() =>
            navigate(
              { pathname: `/g/${event.group.slug}`, search: ctx.search },
              { state: { backTo: 'event' } },
            )
          }
        >
          <GroupMark className="event-group-emoji" group={event.group} />
          <span className="event-group-text">
            <span className="event-group-kicker">Organising group</span>
            <span className="event-group-name">{event.group.name}</span>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      )}

      <section className="event-section" aria-label="Who’s going">
        <button type="button" className="ec-going" onClick={seePeople}>
          {signedIn && event.going?.length > 0 && (
            <span className="map-sheet-faces" aria-hidden="true">
              {event.going.map((p) => (
                <Avatar key={p._id} avatarId={p.avatarId} username={p.username} size="xs" />
              ))}
            </span>
          )}
          <span className="ec-going-text">
            {!signedIn
              ? 'Log in to see all attendees' // visitors don't get the count either (Phase 23)
              : event.interestCount
                ? `${event.interestCount} going`
                : VOICE.empty.going}
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <TasteLine taste={event.taste} />
        <SoloLobbyBox
          key={event.id || event._id}
          event={event}
          signedIn={signedIn}
          onSignIn={ctx.signIn}
          search={ctx.search}
        />
        {people && (
          <ul className="event-people">
            {people.length ? (
              people.map((p) => (
                <li key={p._id}>
                  <Link to={{ pathname: `/u/${p.username}`, search: ctx.search }}>
                    <Avatar avatarId={p.avatarId} username={p.username} size="sm" />
                    <span>@{p.username}</span>
                    {p.location?.localityName && <small>{p.location.localityName}</small>}
                  </Link>
                </li>
              ))
            ) : (
              <li className="event-people-empty">No one yet. Be the first.</li>
            )}
          </ul>
        )}
      </section>

      {event.description && <p className="event-desc">{event.description}</p>}

      <dl className="event-facts">
        {event.type?.name && (
          <>
            <dt>Kind</dt>
            <dd>
              {event.type.emoji} {event.type.name}
            </dd>
          </>
        )}
        {price && (
          <>
            <dt>Price</dt>
            <dd>{price}</dd>
          </>
        )}
        {event.nextDates?.length > 1 && (
          <>
            <dt>Next dates</dt>
            <dd>{event.nextDates.slice(0, 4).map(dayLabel).join(', ')}</dd>
          </>
        )}
      </dl>

      {event.sourceUrl && (
        <a className="ec-source" href={event.sourceUrl} target="_blank" rel="noreferrer noopener">
          View the original post <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}
    </article>
  );
};

export default EventPage;
