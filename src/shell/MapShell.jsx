import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { List as ListIcon, LocateFixed, MapPin, Plus, X } from 'lucide-react';
// mapbox-gl (~500 kB gzipped) is its own chunk: the shell and its chrome paint first, and the
// download starts immediately (spec §17: initial JS before the map ≤ 200 kB gzipped).
const loadMapView = () => import('../map/MapView');
const MapView = lazy(loadMapView);
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
if (typeof window !== 'undefined' && MAPBOX_TOKEN) loadMapView();
import useTimeTheme from '../theme/useTimeTheme';
import { eventsApi, useEvent, useEventTypes, useEvents } from '../api/events';
import { useFeatureFlag } from '../api/config';
import { WINDOWS, WINDOW_LABELS, dayKey, istMidnight, windowFor } from '../events/time';
import { MapControlsContext } from './mapControls';
import VibePicker from '../components/map-ui/VibePicker';
import TimeScrubber from '../components/map-ui/TimeScrubber';
import { scrubTime } from '../events/scrub';
import SurpriseButton from '../components/map-ui/SurpriseButton';
import GlobeToggle from '../components/map-ui/GlobeToggle';
import EventCard from '../components/map-ui/EventCard';
import IntroOverlay from '../intro/IntroOverlay';
import OfflineBanner from '../components/feedback/OfflineBanner';
import TopProgress from '../components/feedback/TopProgress';
import { chipForPicks, hasSeenIntro, markIntroSeen, shouldShowIntro } from '../intro/introState';
import track, { EVENTS } from '../analytics/track';
import { useGeolocation } from '../hooks/useGeolocation';
import Panel from './Panel';
import ShellTopBar from './ShellTopBar';
import useMapUrlState from './useMapUrlState';
import { usePeopleAreas, usePeopleDots, usePeopleStats } from '../api/people';
import { inShade, peopleGeoJSON, withMatchPriority } from '../map/people/data';
import { byPriority, inBounds, nearestTo } from '../map/people/list';
import { matchApi } from '../api/match';
import { canOpenProfiles, claimTarget } from './people/claim';
import useLiveNotifications from '../realtime/useLiveNotifications';
import PeopleHud from './people/PeopleHud';
import PersonPreview from './people/PersonPreview';
// The area list brings a virtualiser; load it when an area is opened.
const AreaSheet = lazy(() => import('./people/AreaSheet'));
const ListSheet = lazy(() => import('./people/ListSheet'));

// How the count line names each window.
const WHEN_TEXT = { today: 'today', tomorrow: 'tomorrow', weekend: 'this weekend' };

/** An API occurrence → what the map, the signs and the card use. */
const toMapEvent = (event) => ({
  ...event,
  id: String(event._id),
  shade: event.type?.shade || 'other', // spec §13: the type's shade drives the shade chips
  shortLabel: event.title,
  typeName: event.type?.name || 'Event',
  typeEmoji: event.type?.emoji || '✨',
  typeColor: event.type?.color || '',
  priceKind: event.price?.kind || 'unknown',
  priceAmount: event.price?.amountInr ?? -1,
  lng: event.location?.coordinates?.[0],
  lat: event.location?.coordinates?.[1],
  goingCount: event.interestCount || 0,
});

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
  base: '/b/',
  events: 'Submit an event',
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
    when,
    types,
    person: personId,
    area: areaId,
    list,
    setMode,
    setShade,
    setEvent,
    setWhen,
    setTypes,
    setPerson,
    setArea,
    setList,
    finishIntro,
    search,
  } = useMapUrlState();
  const isAuthed = useSelector((state) => state.auth.isAuthenticated);
  useLiveNotifications();
  const user = useSelector((state) => state.auth.user);
  const selfId = user?._id || null;
  const [now, setNow] = useState(() => new Date());
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterStep, setFilterStep] = useState(0);
  const [scrubDay, setScrubDay] = useState(() => dayKey(new Date()));
  const [zoomedOut, setZoomedOut] = useState(false);
  // First-visit intro over the globe (spec §16); replayed from Settings with ?intro=1.
  const [introOpen, setIntroOpen] = useState(() => shouldShowIntro(location, hasSeenIntro()));
  const [people, setPeople] = useState(null);
  const geo = useGeolocation();
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [locationPromptOpen, setLocationPromptOpen] = useState(() => !wasLocationDismissed());
  const controlsRef = useRef(null);
  const pageRef = useRef(null);
  const filtersRef = useRef(null);
  const { theme, mode: themeMode, setMode: setThemeMode, clock, setPreview } = useTimeTheme();
  const eventsMode = mode === 'events';
  const eventQuery = useEvents(when);
  const typeQuery = useEventTypes();
  const submissionsOn = useFeatureFlag('eventSubmissions');
  // The selected window (spec §7.4), recomputed when the IST date rolls over.
  const todayKey = dayKey(now);
  const win = useMemo(
    () => windowFor(when, new Date(`${todayKey}T12:00:00+05:30`)),
    [when, todayKey],
  );
  const filterTime = useMemo(
    () => (filterOpen ? scrubTime(scrubDay, filterStep) : null),
    [filterOpen, scrubDay, filterStep],
  );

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
  // The "☰ here" list (Phase 10): who's in the settled view; the list keeps the view it was
  // opened with, so flying to a person from it doesn't reshuffle it.
  const [viewBounds, setViewBounds] = useState(null);
  const [listBounds, setListBounds] = useState(null);
  const handleViewBounds = useCallback(
    (bounds) =>
      setViewBounds((prev) =>
        prev && prev.every((v, i) => Math.abs(v - bounds[i]) < 1e-4) ? prev : bounds,
      ),
    [],
  );
  // Other people only: your own dot isn't listed or counted (owner, Phase 10).
  const others = useMemo(
    () => (selfId ? peopleInShade.filter((p) => p.id !== selfId) : peopleInShade),
    [peopleInShade, selfId],
  );
  const inViewCount = useMemo(
    () => others.filter(inBounds(viewBounds)).length,
    [others, viewBounds],
  );
  const listPeople = useMemo(
    () =>
      list === 'view'
        ? others.filter(inBounds(listBounds || viewBounds)).sort(byPriority(selfId))
        : [],
    [list, others, listBounds, viewBounds, selfId],
  );
  const selfDot = useMemo(
    () => (selfId ? (everyone || []).find((p) => p.id === selfId) || null : null),
    [everyone, selfId],
  );
  const nearPeople = useMemo(
    () => (list === 'near' && selfDot ? nearestTo(peopleInShade, selfDot) : null),
    [list, selfDot, peopleInShade],
  );
  useEffect(() => {
    if (list) fetchScores((list === 'near' ? nearPeople || [] : listPeople).map((p) => p.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when the list opens or changes tab
  }, [list, fetchScores]);
  const openList = useCallback(() => {
    setListBounds(viewBounds);
    setList('view');
  }, [viewBounds, setList]);

  const areaPeople = useMemo(
    () =>
      areaId
        ? peopleInShade
            .filter((p) => p.area === areaId)
            .sort((a, b) => (a.id === selfId ? -1 : b.id === selfId ? 1 : a.priority - b.priority))
        : [],
    [peopleInShade, areaId, selfId],
  );

  const allEvents = useMemo(() => (eventQuery.data || []).map(toMapEvent), [eventQuery.data]);
  const events = useMemo(
    () =>
      allEvents.filter((event) => {
        if (shade !== 'all' && event.shade !== shade) return false;
        if (types.length && !types.includes(String(event.type?._id))) return false;
        if (nearbyOnly && geo.coords && !withinRadius(event.location?.coordinates, geo.coords))
          return false;
        if (!filterTime) return true;
        const time = filterTime.getTime();
        const start = new Date(event.startsAt).getTime();
        const end = new Date(event.endsAt).getTime();
        return start <= time + 60 * 60 * 1000 && end >= time;
      }),
    [allEvents, shade, filterTime, types, nearbyOnly, geo.coords],
  );

  // The open card is whatever ?event= points at, so links and Back work. A link to an event
  // outside the selected window (/e/:id, a saved plan) is fetched on its own (spec §13).
  const listed = eventsMode && eventId ? allEvents.find((e) => e.id === eventId) : null;
  const linked = useEvent(eventId, {
    enabled: eventsMode && Boolean(eventId) && !listed && !eventQuery.isPending,
  });
  const openEvent = useMemo(() => {
    if (!eventsMode || !eventId) return null;
    const found =
      listed ||
      (linked.data && String(linked.data._id).startsWith(eventId.split('_')[0])
        ? toMapEvent(linked.data)
        : null);
    if (!found) return null;
    const starts = new Date(found.startsAt).getTime();
    const ends = new Date(found.endsAt || starts + 10800000).getTime();
    return { ...found, isLive: starts <= now.getTime() && now.getTime() < ends };
  }, [eventsMode, eventId, listed, linked.data, now]);

  // Fly to a linked event that isn't on the map in this window.
  const flownRef = useRef(null);
  useEffect(() => {
    if (listed || !linked.data || flownRef.current === eventId) return;
    flownRef.current = eventId;
    const coordinates = linked.data.location?.coordinates;
    if (coordinates) controlsRef.current?.flyToArea(coordinates);
  }, [listed, linked.data, eventId]);
  useEffect(() => {
    if (linked.isError) toast('That event isn’t on the map any more.');
  }, [linked.isError]);
  const refetchEvents = useCallback(() => {
    eventQuery.refetch();
    if (linked.data) linked.refetch();
  }, [eventQuery, linked]);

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
  // The scrubber stays inside the selected window (also when the IST date rolls over).
  useEffect(() => {
    if (!win.days.includes(scrubDay)) setScrubDay(win.days[0]);
  }, [win, scrubDay]);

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

  const handleOpenEvent = useCallback(
    (event) => {
      if (event?.id) track(EVENTS.EVENT_OPENED, { from: 'map', mode: 'events' });
      setEvent(event?.id || null);
    },
    [setEvent],
  );
  // A visit that starts on an event (a shared /e/ link or ?event=) counts as opened from a link.
  const initialEventRef = useRef(eventId);
  useEffect(() => {
    if (initialEventRef.current) track(EVENTS.EVENT_OPENED, { from: 'link', mode: 'events' });
  }, []);
  // "Claim your dot" (spec §7.3): the dot lights once there's a location and a filled shade.
  const hadDotRef = useRef(user ? claimTarget(user) === null : null);
  useEffect(() => {
    if (!user) {
      hadDotRef.current = null;
      return;
    }
    const hasDot = claimTarget(user) === null;
    if (hadDotRef.current === false && hasDot) track(EVENTS.DOT_CLAIMED);
    hadDotRef.current = hasDot;
  }, [user]);
  const handleOpenPerson = useCallback((id) => setPerson(id), [setPerson]);
  const handleOpenArea = useCallback(
    (area) => {
      // A merged cluster (a region or Delhi NCR) zooms in; only local areas open their list.
      if (area.level && area.level !== 'local') {
        controlsRef.current?.flyToCluster(area);
        return;
      }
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
    else if (list) setList(null);
    if (eventId) setEvent(null);
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
  }, [eventId, setEvent, personId, setPerson, areaId, setArea, list, setList]);
  const replayIntro = new URLSearchParams(location.search).get('intro') === '1';
  useEffect(() => {
    if (replayIntro) setIntroOpen(true);
  }, [replayIntro]);
  const handleIntroDone = useCallback(
    ({ picks, skipped }) => {
      markIntroSeen();
      track(EVENTS.INTRO_COMPLETED, { skipped, picks: picks.length });
      picks.forEach((pick) => track(EVENTS.SHADE_PICKED, { shade: pick }));
      setIntroOpen(false);
      finishIntro(chipForPicks(picks));
    },
    [finishIntro],
  );
  const signIn = useCallback(
    () => navigate(`/login?next=${encodeURIComponent(`/${search}`)}`),
    [navigate, search],
  );
  const handleInterest = useCallback(
    async (event) => {
      if (!isAuthed) return signIn();
      try {
        const result = await eventsApi.toggleInterest(event.id);
        toast.success(result.interested ? 'You’re in. Interlinked ✨' : 'Removed from the list');
        refetchEvents();
      } catch {
        toast.error('Could not update your plans. Try again.');
      }
      return undefined;
    },
    [refetchEvents, isAuthed, signIn],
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
        refetchEvents();
        toast.success(result.saved ? 'Saved to your plans' : 'Removed from wishlist');
      } catch {
        toast.error('Could not update your wishlist.');
      }
      return undefined;
    },
    [refetchEvents, isAuthed, signIn],
  );
  const surprise = useCallback(() => {
    if (!events.length) {
      toast('No events match these filters.');
      return;
    }
    const selected = events[Math.floor(Math.random() * events.length)];
    controlsRef.current?.surprise(selected);
  }, [events]);

  // A panel opened from another panel (a profile from /b/) goes back to it; others close to the map.
  const backTo = location.state?.backTo;
  const closePanel = useCallback(
    () => (backTo ? navigate(-1) : navigate({ pathname: '/', search })),
    [navigate, search, backTo],
  );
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
            onViewportBounds={handleViewBounds}
            onOpenEvent={handleOpenEvent}
            onCloseCard={handleCloseCard}
            introPending={introOpen}
            onZoomedOutChange={setZoomedOut}
            controlsRef={controlsRef}
          />
        </Suspense>
      ) : (
        <MissingToken />
      )}
      <div className="noir-grain" aria-hidden="true" />
      {introOpen && <IntroOverlay onStart={loadMapView} onDone={handleIntroDone} />}
      <OfflineBanner />
      <TopProgress />
      <div className="map-chrome" inert={introOpen || undefined}>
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

        {peopleMode && inViewCount > 0 && (
          <button
            type="button"
            className="map-list-btn surf"
            aria-label={`List the ${inViewCount} ${inViewCount === 1 ? 'person' : 'people'} in view`}
            title="List people here"
            aria-pressed={Boolean(list)}
            onClick={list ? () => setList(null) : openList}
          >
            <ListIcon size={16} aria-hidden="true" />
            <span>{inViewCount} here</span>
          </button>
        )}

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
            <section className="map-filters" ref={filtersRef} aria-label="Event filters">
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
              <div className="map-when" role="group" aria-label="When">
                {WINDOWS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    className="map-when-chip surf"
                    aria-pressed={when === w}
                    onClick={() => setWhen(w)}
                  >
                    {WINDOW_LABELS[w]}
                  </button>
                ))}
                {submissionsOn && (
                  <button
                    type="button"
                    className="map-when-chip map-when-add surf"
                    aria-label="Add an event"
                    onClick={() => navigate({ pathname: '/events/submit', search })}
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span className="map-when-add-long">Add an event</span>
                    <span className="map-when-add-short">Add</span>
                  </button>
                )}
              </div>
              <VibePicker
                selected={types}
                types={typeQuery.data || []}
                count={events.length}
                onChange={setTypes}
              />
              {filterOpen && (
                <TimeScrubber
                  value={filterStep}
                  onChange={setFilterStep}
                  day={scrubDay}
                  days={win.days}
                  onDay={setScrubDay}
                  count={events.length}
                  now={now}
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
                      // Start at "now" on today; at 6 pm on another day.
                      const day = win.days.includes(todayKey) ? todayKey : win.days[0];
                      setScrubDay(day);
                      setFilterStep(
                        day === todayKey ? Math.floor((now - istMidnight(day)) / 1_800_000) : 36,
                      );
                    }
                  }}
                >
                  ◷ Time filter
                </button>
                <span className="map-event-count">
                  {events.length} {events.length === 1 ? 'plan' : 'plans'}{' '}
                  {nearbyOnly && geo.coords ? 'within 25 km' : WHEN_TEXT[when]}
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
            </section>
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
                <h2>Who’s going</h2>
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
        <MapControlsContext.Provider value={controlsRef}>
          <Panel
            key={section}
            label={PANEL_LABELS[section] || 'Panel'}
            onClose={closePanel}
            // Desktop: dim and blur the map behind page panels. Not for Submit an event, whose
            // venue pin needs the map (spec §13).
            backdrop={section !== 'events'}
            contentKey={location.pathname}
            // The submit form needs the map visible for its venue pin.
            initialSnap={section === 'events' ? 'half' : 'full'}
          >
            {outlet}
          </Panel>
        </MapControlsContext.Provider>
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
            <AreaSheet
              area={openArea}
              people={areaPeople}
              shade={shade}
              onOpenPerson={openFromArea}
            />
          </Suspense>
        </Panel>
      ) : list ? (
        <Panel key="list" label="People list" initialSnap="half" onClose={() => setList(null)}>
          <Suspense fallback={null}>
            <ListSheet
              tab={list}
              onTab={setList}
              viewPeople={listPeople}
              nearPeople={nearPeople}
              everyone={others}
              selfId={selfId}
              shade={shade}
              onOpenPerson={openFromArea}
              claim={claimTarget(user)}
              search={search}
            />
          </Suspense>
        </Panel>
      ) : null}
    </div>
  );
};

export default MapShell;
