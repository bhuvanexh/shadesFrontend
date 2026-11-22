import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import MapView, { MAPBOX_TOKEN } from '../../map/MapView';
import useTimeTheme from '../../theme/useTimeTheme';
import { useEventTypes, usePublicEvents, eventsApi } from '../../api/events';
import ClockHud from '../../components/map-ui/ClockHud';
import ThemeDial from '../../components/map-ui/ThemeDial';
import AccountButton from '../../components/map-ui/AccountButton';
import VibePicker from '../../components/map-ui/VibePicker';
import TimeScrubber from '../../components/map-ui/TimeScrubber';
import SurpriseButton from '../../components/map-ui/SurpriseButton';
import GlobeToggle from '../../components/map-ui/GlobeToggle';
import EventCard from '../../components/map-ui/EventCard';
import IntroOverlay from '../../components/map-ui/IntroOverlay';
import { LocateFixed, MapPin, X } from 'lucide-react';
import { useGeolocation } from '../../hooks/useGeolocation';

const wasLocationDismissed = () => {
  try {
    return sessionStorage.getItem('shades_location_prompt_dismissed') === '1';
  } catch {
    return false;
  }
};
const withinRadius = (coordinates, origin, radiusKm = 25) => {
  const [lng, lat] = coordinates || [];
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
  const radians = (value) => (value * Math.PI) / 180;
  const a =
    Math.sin(radians(lat - origin.lat) / 2) ** 2 +
    Math.cos(radians(origin.lat)) *
      Math.cos(radians(lat)) *
      Math.sin(radians(lng - origin.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a)))) <= radiusKm;
};

const MissingToken = () => (
  <div className="map-fail">
    <div>
      <h1>The map needs a key</h1>
      <p>
        Add <code>VITE_MAPBOX_TOKEN</code> to <code>frontend/.env</code> and restart the dev server.
      </p>
      <p>Get a public token at mapbox.com and restrict it by URL before shipping.</p>
    </div>
  </div>
);
const todayKey = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
const istMidnight = (date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (key) => Number(parts.find((part) => part.type === key)?.value);
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day')) - 330 * 60_000);
};
const Home = () => {
  const navigate = useNavigate();
  const isAuthed = useSelector((state) => state.auth.isAuthenticated);
  const user = useSelector((state) => state.auth.user);
  const [now, setNow] = useState(() => new Date());
  const [typeId, setTypeId] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterTime, setFilterTime] = useState(null);
  const [filterStep, setFilterStep] = useState(0);
  const [openEvent, setOpenEvent] = useState(null);
  const [zoomedOut, setZoomedOut] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const [people, setPeople] = useState(null);
  const location = useGeolocation();
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [locationPromptOpen, setLocationPromptOpen] = useState(() => !wasLocationDismissed());
  const controlsRef = useRef(null);
  const pageRef = useRef(null);
  const filtersRef = useRef(null);
  const { theme, mode, setMode, clock } = useTimeTheme();
  const eventQuery = usePublicEvents();
  const typeQuery = useEventTypes();
  const allEvents = useMemo(
    () =>
      (eventQuery.data || []).map((event) => ({
        ...event,
        id: String(event._id),
        shade: event.type?.slug || 'all',
        shortLabel: event.title,
        typeName: event.type?.name || 'Event',
        typeEmoji: event.type?.emoji || '✨',
        typeColor: event.type?.color || '',
        priceKind: event.price?.kind || 'unknown',
        priceAmount: event.price?.amountInr ?? -1,
        lng: event.location?.coordinates?.[0],
        lat: event.location?.coordinates?.[1],
        goingCount: event.interestCount || 0,
      })),
    [eventQuery.data],
  );
  const events = useMemo(
    () =>
      allEvents.filter((event) => {
        if (typeId && String(event.type?._id) !== String(typeId)) return false;
        if (
          nearbyOnly &&
          location.coords &&
          !withinRadius(event.location?.coordinates, location.coords)
        )
          return false;
        if (!filterTime) return true;
        const time = filterTime.getTime();
        const start = new Date(event.startsAt).getTime();
        const end = new Date(event.endsAt).getTime();
        return start <= time + 60 * 60 * 1000 && end >= time;
      }),
    [allEvents, filterTime, typeId, nearbyOnly, location.coords],
  );
  useEffect(() => {
    if (location.coords) {
      setNearbyOnly(true);
      setLocationPromptOpen(false);
    }
  }, [location.coords]);

  // Previously granted permission can be reused without another browser prompt.
  useEffect(() => {
    let active = true;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((permission) => {
        if (active && permission.state === 'granted') location.request();
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.request]);
  useEffect(() => {
    if (!filtersRef.current) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      pageRef.current?.style.setProperty(
        '--map-controls-height',
        `${entry.borderBoxSize?.[0]?.blockSize || entry.contentRect.height}px`,
      );
    });
    observer.observe(filtersRef.current);
    return () => observer.disconnect();
  }, []);
  const dismissLocation = () => {
    setLocationPromptOpen(false);
    try {
      sessionStorage.setItem('shades_location_prompt_dismissed', '1');
    } catch {
      /* optional preference */
    }
  };
  const showAllAreas = () => {
    setNearbyOnly(false);
    setOpenEvent(null);
    controlsRef.current?.flyToDelhi();
  };
  const showNearby = () => {
    if (!location.coords) {
      setLocationPromptOpen(true);
      return;
    }
    setNearbyOnly(true);
    setOpenEvent(null);
    controlsRef.current?.flyToLocation();
  };

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (filterTime && todayKey(filterTime) !== todayKey(now)) setFilterTime(new Date(now));
  }, [now, filterTime]);
  const handleCloseCard = useCallback(() => {
    setOpenEvent(null);
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
  }, []);
  const handleIntroPlay = useCallback((duration) => {
    setIntroVisible(true);
    window.setTimeout(() => setIntroVisible(false), 1300 + Math.min(duration, 6000) / 3);
  }, []);
  const handleInterest = useCallback(
    async (event) => {
      if (!isAuthed) {
        navigate('/login?next=/');
        return;
      }
      try {
        const result = await eventsApi.toggleInterest(event.id);
        toast.success(result.interested ? 'You’re on the list ✨' : 'Removed from the list');
        eventQuery.refetch();
        setOpenEvent({ ...event, isInterested: result.interested, interestCount: result.count });
      } catch {
        toast.error('Could not update your plans. Try again.');
      }
    },
    [eventQuery, isAuthed, navigate],
  );
  const handlePeople = useCallback(
    async (event) => {
      if (!isAuthed) {
        navigate('/login?next=/');
        return;
      }
      try {
        setPeople(await eventsApi.interested(event.id));
      } catch {
        toast.error('Could not load the people yet.');
      }
    },
    [isAuthed, navigate],
  );
  const handleSave = useCallback(
    async (event) => {
      if (!isAuthed) {
        navigate('/login?next=/');
        return;
      }
      try {
        const result = await eventsApi.toggleSave(event.id);
        await eventQuery.refetch();
        setOpenEvent({ ...event, isSaved: result.saved });
        toast.success(result.saved ? 'Saved for later' : 'Removed from wishlist');
      } catch {
        toast.error('Could not update your wishlist.');
      }
    },
    [eventQuery, isAuthed, navigate],
  );
  const surprise = useCallback(() => {
    if (!events.length) {
      toast('No events match these filters.');
      return;
    }
    const selected = events[Math.floor(Math.random() * events.length)];
    controlsRef.current?.surprise(selected);
  }, [events]);

  if (!MAPBOX_TOKEN) return <MissingToken />;
  return (
    <div className="map-page" ref={pageRef}>
      <MapView
        events={events}
        effectiveTime={now.getTime()}
        theme={theme}
        userLocation={location.coords}
        onOpenEvent={setOpenEvent}
        onCloseCard={handleCloseCard}
        onIntroPlay={handleIntroPlay}
        onZoomedOutChange={setZoomedOut}
        controlsRef={controlsRef}
      />
      <div className="map-chrome">
        <IntroOverlay theme={theme} visible={introVisible} />
        <ClockHud clock={clock} theme={theme} mode={mode} />
        <ThemeDial mode={mode} onChange={setMode} />
        <AccountButton />
        {isAuthed && (
          <a className="map-saved-link surf" href="/saved">
            ♡ Saved
          </a>
        )}
        {isAuthed && user?.role === 'admin' && (
          <a className="map-admin-link surf" href="/admin">
            Admin
          </a>
        )}
        <GlobeToggle
          zoomedOut={zoomedOut}
          onToWorld={() => controlsRef.current?.flyToWorld()}
          onToDelhi={() => controlsRef.current?.flyToDelhi()}
        />
        <button
          className="map-locate surf"
          type="button"
          aria-label="Show events near me"
          title="Show events near me"
          onClick={showNearby}
        >
          <LocateFixed size={20} />
        </button>
        {!location.coords && locationPromptOpen && (
          <aside className="nearby-prompt surf" aria-label="Find events near you">
            <button
              className="nearby-prompt-close"
              type="button"
              aria-label="Dismiss location prompt"
              onClick={dismissLocation}
            >
              <X size={17} />
            </button>
            <span className="nearby-prompt-icon">
              <MapPin size={20} />
            </span>
            <div>
              <strong>Find plans around you</strong>
              <p>Use your location to show nearby events. Shades won’t save it to your profile.</p>
            </div>
            <button
              type="button"
              className="nearby-prompt-allow"
              disabled={location.loading}
              onClick={location.request}
            >
              <LocateFixed size={16} />
              {location.loading ? 'Finding you…' : 'Use my location'}
            </button>
            {location.error && (
              <p className="nearby-prompt-error" role="status">
                {location.errorCode === 1
                  ? 'Location is blocked. Allow it in your browser’s site settings, then try again. You can also keep browsing.'
                  : location.errorCode === 'unsupported'
                    ? 'This browser can’t share your location. You can still explore all Delhi NCR events.'
                    : 'Location wasn’t available. You can keep browsing or try again.'}
              </p>
            )}
          </aside>
        )}
        <div className="map-filters" ref={filtersRef}>
          {nearbyOnly &&
            location.coords &&
            !eventQuery.isPending &&
            !eventQuery.isError &&
            !events.length && (
              <div className="nearby-empty surf" role="status">
                <strong>No matching plans within 25 km.</strong>
                <span>Explore the wider Delhi NCR map for more plans.</span>
                <button type="button" onClick={showAllAreas}>
                  Show all Delhi NCR events
                </button>
              </div>
            )}
          <VibePicker
            active={typeId}
            types={typeQuery.data || []}
            onChange={(next) => {
              setTypeId(next);
              setOpenEvent(null);
            }}
          />
          {filterOpen && (
            <TimeScrubber
              value={filterStep}
              onChange={(step) => {
                setFilterStep(step);
                setFilterTime(new Date(istMidnight(now).getTime() + step * 30 * 60_000));
              }}
              time={filterTime || now}
              count={events.length}
            />
          )}
          <div className="map-action-row">
            <button
              type="button"
              className="map-filter-toggle surf"
              aria-expanded={filterOpen}
              onClick={() => {
                const next = !filterOpen;
                setFilterOpen(next);
                if (next) {
                  const step = Math.max(
                    0,
                    Math.floor((now.getTime() - istMidnight(now).getTime()) / 1_800_000),
                  );
                  setFilterStep(step);
                  setFilterTime(new Date(istMidnight(now).getTime() + step * 1_800_000));
                } else setFilterTime(null);
              }}
            >
              ◷ Time filter
            </button>
            <span className="map-event-count">
              {events.length} {events.length === 1 ? 'plan' : 'plans'}{' '}
              {nearbyOnly && location.coords ? 'within 25 km' : 'around today'}
            </span>
            {location.coords && (
              <button
                type="button"
                className="map-filter-toggle surf"
                aria-label={nearbyOnly ? 'Show all Delhi NCR events' : 'Show nearby events'}
                aria-pressed={nearbyOnly}
                onClick={nearbyOnly ? showAllAreas : showNearby}
              >
                {nearbyOnly ? 'Near me' : 'Delhi NCR'}
              </button>
            )}
            {isAuthed && (
              <a className="map-filter-toggle surf" href="/people">
                People
              </a>
            )}
            <SurpriseButton onClick={surprise} />
          </div>
        </div>
        <EventCard
          event={openEvent}
          onClose={handleCloseCard}
          onGoing={handleInterest}
          onPeople={handlePeople}
          onSave={handleSave}
          now={now}
        />
        {people && (
          <aside className="map-sheet surf is-open map-people-sheet">
            <button
              type="button"
              className="map-sheet-x"
              onClick={() => setPeople(null)}
              aria-label="Close"
            >
              ×
            </button>
            <h2>People interested</h2>
            {people.length ? (
              people.map((person) => (
                <p key={person._id}>
                  @{person.username} <small>{person.location?.localityName}</small>
                </p>
              ))
            ) : (
              <p>Be the first to make a plan.</p>
            )}
          </aside>
        )}
        {eventQuery.isError && (
          <div className="map-toast surf">
            Events couldn’t load. Check that the backend is running.
          </div>
        )}
      </div>
    </div>
  );
};
export default Home;
