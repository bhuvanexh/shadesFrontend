import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { LocateFixed, MapPin, X } from 'lucide-react';
// mapbox-gl (~500 kB gzipped) is its own chunk: the shell and its chrome paint first, and the
// download starts immediately (spec §17: initial JS before the map ≤ 200 kB gzipped).
const loadMapView = () => import('../map/MapView');
const MapView = lazy(loadMapView);
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
if (typeof window !== 'undefined' && MAPBOX_TOKEN) loadMapView();
import useTimeTheme from '../theme/useTimeTheme';
import { useEventTypes, usePublicEvents, eventsApi } from '../api/events';
import VibePicker from '../components/map-ui/VibePicker';
import TimeScrubber from '../components/map-ui/TimeScrubber';
import SurpriseButton from '../components/map-ui/SurpriseButton';
import GlobeToggle from '../components/map-ui/GlobeToggle';
import EventCard from '../components/map-ui/EventCard';
import IntroOverlay from '../components/map-ui/IntroOverlay';
import { useGeolocation } from '../hooks/useGeolocation';
import Panel from './Panel';
import ShellTopBar from './ShellTopBar';
import useMapUrlState from './useMapUrlState';
import { usePeopleAreas, usePeopleDots, usePeopleStats } from '../api/people';
import { inShade, peopleGeoJSON, withMatchPriority } from '../map/people/data';
import { matchApi } from '../api/match';
import { canOpenProfiles } from './people/claim';
import useLiveNotifications from '../realtime/useLiveNotifications';
import PeopleHud from './people/PeopleHud';
import PersonPreview from './people/PersonPreview';
// The area list brings a virtualiser; load it when an area is opened.
const AreaSheet = lazy(() => import('./people/AreaSheet'));

// Event types → shades on the client until Phase 8 adds `shade` to event types (DECISIONS,
// Phase 3). Other types appear under "All" only.
export const TYPE_SLUGS_FOR_SHADE = { music: ['music'], film: ['film-art'], books: ['books'] };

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

const PANEL_LABELS = {
  login: 'Sign in',
  onboarding: 'Fill one shade',
  me: 'Your account',
  saved: 'Saved events',
  u: 'Profile',
  shades: 'Shade editor',
  connections: 'Connections',
  notifications: 'Notifications',
  i: 'Interlinked test',
  base: 'Base',
};

/**
 * The persistent root layout (spec §7.1): owns the ONE Mapbox map for the whole app, the top
 * bar, People | Events modes, and renders every other route as a panel over the map. The map is
 * never unmounted while moving between routes.
 */
const MapShell = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const {
    mode,
    shade,
    event: eventId,
    person: personId,
    area: areaId,
    setMode,
    setShade,
    setEvent,
    setPerson,
    setArea,
    search,
  } = useMapUrlState();
  const isAuthed = useSelector((state) => state.auth.isAuthenticated);
  useLiveNotifications();
  const user = useSelector((state) => state.auth.user);
  const selfId = user?._id || null;
  const [now, setNow] = useState(() => new Date());
  const [typeId, setTypeId] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterTime, setFilterTime] = useState(null);
  const [filterStep, setFilterStep] = useState(0);
  const [zoomedOut, setZoomedOut] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const [people, setPeople] = useState(null);
  const geo = useGeolocation();
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [locationPromptOpen, setLocationPromptOpen] = useState(() => !wasLocationDismissed());
  const controlsRef = useRef(null);
  const pageRef = useRef(null);
  const filtersRef = useRef(null);
  const { theme, mode: themeMode, setMode: setThemeMode, clock, setPreview } = useTimeTheme();
  const eventsMode = mode === 'events';
  const eventQuery = usePublicEvents();
  const typeQuery = useEventTypes();

  // ── People mode (spec §7.2–7.3) ───────────────────────────────────────
  const peopleMode = !eventsMode;
  const dotsQuery = usePeopleDots({ enabled: peopleMode });
  const areasQuery = usePeopleAreas(shade, { enabled: peopleMode });
  const statsQuery = usePeopleStats({ enabled: peopleMode });
  const everyone = dotsQuery.data;
  // Match scores for people seen on the map (spec §7.2): fetched when the camera settles, at most
  // 200 per request, kept for the session. Visitors and shade-less viewers keep the stable order.
  const [scores, setScores] = useState({});
  const scoresRef = useRef(scores);
  scoresRef.current = scores;
  const scoring = canOpenProfiles(user);
  const shadesKey = (user?.unlockedShades || []).join(',');
  useEffect(() => setScores({}), [selfId, shadesKey]);
  const fetchScores = useCallback(
    (ids) => {
      if (!scoring) return;
      const missing = ids.filter((id) => id !== selfId && !(id in scoresRef.current)).slice(0, 200);
      if (!missing.length) return;
      // Mark as requested so a second settle doesn't ask again.
      setScores((prev) => ({ ...prev, ...Object.fromEntries(missing.map((id) => [id, null])) }));
      matchApi
        .priorities(missing)
        .then((got) => setScores((prev) => ({ ...prev, ...got })))
        .catch(() => {});
    },
    [scoring, selfId],
  );
  const peopleInShade = useMemo(
    () => withMatchPriority((everyone || []).filter(inShade(shade)), scores),
    [everyone, shade, scores],
  );
  const peopleData = useMemo(
    () => peopleGeoJSON(peopleInShade, { selfId }),
    [peopleInShade, selfId],
  );
  const openPerson = useMemo(
    () => (personId ? (everyone || []).find((p) => p.id === personId) || null : null),
    [everyone, personId],
  );
  const openArea = useMemo(
    () => (areaId ? (areasQuery.data || []).find((a) => a.id === areaId) || null : null),
    [areasQuery.data, areaId],
  );
  useEffect(() => {
    if (areaId) fetchScores(peopleInShade.filter((p) => p.area === areaId).map((p) => p.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opened area
  }, [areaId, fetchScores]);
  const areaPeople = useMemo(
    () =>
      areaId
        ? peopleInShade
            .filter((p) => p.area === areaId)
            .sort((a, b) => (a.id === selfId ? -1 : b.id === selfId ? 1 : a.priority - b.priority))
        : [],
    [peopleInShade, areaId, selfId],
  );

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
        if (shade !== 'all' && !TYPE_SLUGS_FOR_SHADE[shade]?.includes(event.type?.slug))
          return false;
        if (typeId && String(event.type?._id) !== String(typeId)) return false;
        if (nearbyOnly && geo.coords && !withinRadius(event.location?.coordinates, geo.coords))
          return false;
        if (!filterTime) return true;
        const time = filterTime.getTime();
        const start = new Date(event.startsAt).getTime();
        const end = new Date(event.endsAt).getTime();
        return start <= time + 60 * 60 * 1000 && end >= time;
      }),
    [allEvents, shade, filterTime, typeId, nearbyOnly, geo.coords],
  );

  // The open card is whatever ?event= points at, so links and Back work.
  const openEvent = useMemo(() => {
    if (!eventsMode || !eventId) return null;
    const found = allEvents.find((e) => e.id === eventId);
    if (!found) return null;
    const starts = new Date(found.startsAt).getTime();
    const ends = new Date(found.endsAt || starts + 10800000).getTime();
    return { ...found, isLive: starts <= now.getTime() && now.getTime() < ends };
  }, [eventsMode, eventId, allEvents, now]);

  // The scrubber previews the lighting of the time being looked at (spec §15).
  useEffect(() => {
    setPreview(eventsMode ? filterTime : null);
    return () => setPreview(null);
  }, [eventsMode, filterTime, setPreview]);

  useEffect(() => {
    if (geo.coords) {
      setNearbyOnly(true);
      setLocationPromptOpen(false);
    }
  }, [geo.coords]);

  // Previously granted permission can be reused without another browser prompt.
  useEffect(() => {
    let active = true;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((permission) => {
        if (active && permission.state === 'granted') geo.request();
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [geo.request]);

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
  }, [eventsMode]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (filterTime && todayKey(filterTime) !== todayKey(now)) setFilterTime(new Date(now));
  }, [now, filterTime]);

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
    setEvent(null);
    controlsRef.current?.flyToDelhi();
  };
  const showNearby = () => {
    if (!geo.coords) {
      setLocationPromptOpen(true);
      return;
    }
    setNearbyOnly(true);
    setEvent(null);
    controlsRef.current?.flyToLocation();
  };

  const handleOpenEvent = useCallback((event) => setEvent(event?.id || null), [setEvent]);
  const handleOpenPerson = useCallback((id) => setPerson(id), [setPerson]);
  const handleOpenArea = useCallback(
    (area) => {
      setArea(area.id);
      controlsRef.current?.flyToArea(area.center);
    },
    [setArea],
  );
  const openFromArea = useCallback(
    (person) => {
      setPerson(person.id);
      controlsRef.current?.flyToPerson([person.lng, person.lat]);
    },
    [setPerson],
  );
  const handleCloseCard = useCallback(() => {
    if (personId) setPerson(null);
    else if (areaId) setArea(null);
    if (eventId) setEvent(null);
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
  }, [eventId, setEvent, personId, setPerson, areaId, setArea]);
  const handleIntroPlay = useCallback((duration) => {
    setIntroVisible(true);
    window.setTimeout(() => setIntroVisible(false), 1300 + Math.min(duration, 6000) / 3);
  }, []);
  const signIn = useCallback(
    () => navigate(`/login?next=${encodeURIComponent(`/${search}`)}`),
    [navigate, search],
  );
  const handleInterest = useCallback(
    async (event) => {
      if (!isAuthed) return signIn();
      try {
        const result = await eventsApi.toggleInterest(event.id);
        toast.success(result.interested ? 'You’re on the list ✨' : 'Removed from the list');
        eventQuery.refetch();
      } catch {
        toast.error('Could not update your plans. Try again.');
      }
      return undefined;
    },
    [eventQuery, isAuthed, signIn],
  );
  const handlePeople = useCallback(
    async (event) => {
      if (!isAuthed) return signIn();
      try {
        setPeople(await eventsApi.interested(event.id));
      } catch {
        toast.error('Could not load the people yet.');
      }
      return undefined;
    },
    [isAuthed, signIn],
  );
  const handleSave = useCallback(
    async (event) => {
      if (!isAuthed) return signIn();
      try {
        const result = await eventsApi.toggleSave(event.id);
        await eventQuery.refetch();
        toast.success(result.saved ? 'Saved for later' : 'Removed from wishlist');
      } catch {
        toast.error('Could not update your wishlist.');
      }
      return undefined;
    },
    [eventQuery, isAuthed, signIn],
  );
  const surprise = useCallback(() => {
    if (!events.length) {
      toast('No events match these filters.');
      return;
    }
    const selected = events[Math.floor(Math.random() * events.length)];
    controlsRef.current?.surprise(selected);
  }, [events]);

  const closePanel = useCallback(() => navigate({ pathname: '/', search }), [navigate, search]);
  const section = location.pathname.split('/')[1];

  return (
    <div className="map-page" ref={pageRef}>
      {MAPBOX_TOKEN ? (
        <Suspense fallback={<div className="map-canvas" aria-hidden="true" />}>
          <MapView
            events={eventsMode ? events : []}
            effectiveTime={now.getTime()}
            theme={theme}
            userLocation={eventsMode ? geo.coords : null}
            mode={mode}
            peopleData={peopleData}
            people={peopleInShade}
            areas={areasQuery.data}
            shade={shade}
            selfId={selfId}
            onOpenPerson={handleOpenPerson}
            onOpenArea={handleOpenArea}
            onViewportPeople={fetchScores}
            onOpenEvent={handleOpenEvent}
            onCloseCard={handleCloseCard}
            onIntroPlay={handleIntroPlay}
            onZoomedOutChange={setZoomedOut}
            controlsRef={controlsRef}
          />
        </Suspense>
      ) : (
        <MissingToken />
      )}
      <div className="noir-grain" aria-hidden="true" />
      <div className="map-chrome">
        <IntroOverlay theme={theme} visible={introVisible} />
        <ShellTopBar
          mode={mode}
          onMode={setMode}
          shade={shade}
          onShade={setShade}
          clock={clock}
          theme={theme}
          themeMode={themeMode}
          onThemeMode={setThemeMode}
        />
        <GlobeToggle
          zoomedOut={zoomedOut}
          onToWorld={() => controlsRef.current?.flyToWorld()}
          onToDelhi={() => controlsRef.current?.flyToDelhi()}
        />

        {peopleMode && (
          <PeopleHud
            stats={statsQuery.data}
            user={user}
            shade={shade}
            visibleCount={peopleInShade.length}
            loading={dotsQuery.isPending}
            error={dotsQuery.isError}
            search={search}
          />
        )}

        {eventsMode && (
          <>
            <button
              className="map-locate surf"
              type="button"
              aria-label="Show events near me"
              title="Show events near me"
              onClick={showNearby}
            >
              <LocateFixed size={20} />
            </button>
            {!geo.coords && locationPromptOpen && (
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
                  <p>Use your location to show nearby events. Shades won’t save it anywhere.</p>
                </div>
                <button
                  type="button"
                  className="nearby-prompt-allow"
                  disabled={geo.loading}
                  onClick={geo.request}
                >
                  <LocateFixed size={16} />
                  {geo.loading ? 'Finding you…' : 'Use my location'}
                </button>
                {geo.error && (
                  <p className="nearby-prompt-error" role="status">
                    {geo.errorCode === 1
                      ? 'Location is blocked. Allow it in your browser’s site settings, then try again. You can also keep browsing.'
                      : 'Location wasn’t available. You can keep browsing or try again.'}
                  </p>
                )}
              </aside>
            )}
            <div className="map-filters" ref={filtersRef}>
              {nearbyOnly &&
                geo.coords &&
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
                  setEvent(null);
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
                  {nearbyOnly && geo.coords ? 'within 25 km' : 'around today'}
                </span>
                {geo.coords && (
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
          </>
        )}
      </div>

      {outlet ? (
        <Panel key={section} label={PANEL_LABELS[section] || 'Panel'} onClose={closePanel}>
          {outlet}
        </Panel>
      ) : personId ? (
        <Panel
          key="person"
          label={openPerson ? `@${openPerson.username}` : 'Person'}
          initialSnap="half"
          onClose={() => setPerson(null)}
        >
          <PersonPreview person={openPerson} user={user} search={search} />
        </Panel>
      ) : areaId ? (
        <Panel
          key="area"
          label={openArea ? `People in ${openArea.locality}` : 'Area'}
          initialSnap="half"
          onClose={() => setArea(null)}
        >
          <Suspense fallback={null}>
            <AreaSheet area={openArea} people={areaPeople} onOpenPerson={openFromArea} />
          </Suspense>
        </Panel>
      ) : null}
    </div>
  );
};

export default MapShell;
