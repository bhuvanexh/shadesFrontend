import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import {
  Crosshair,
  List as ListIcon,
  LocateFixed,
  Navigation2,
  Rewind,
  Sparkles,
} from 'lucide-react';
// mapbox-gl (~500 kB gzipped) is its own chunk: the shell and its chrome paint first, and the
// download starts immediately (spec §17: initial JS before the map ≤ 200 kB gzipped).
const loadMapView = () => import('../map/MapView');
const MapView = lazy(loadMapView);
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
if (typeof window !== 'undefined' && MAPBOX_TOKEN) loadMapView();
import useTimeTheme from '../theme/useTimeTheme';
import { eventsApi, useEvent, useEventTypes, useEvents } from '../api/events';
import { useFeatureFlag } from '../api/config';
import { dayKey, istMidnight, windowFor } from '../events/time';
import { MapControlsContext } from './mapControls';
import { scrubTime } from '../events/scrub';
import { nearMeFrame } from '../events/nearby';
import { EventsContext } from './events/EventsContext';
import { PeopleContext } from './people/PeopleContext';
import EventsDock from './events/EventsDock';
import VenueSheet from './events/VenueSheet';
import GlobeToggle from '../components/map-ui/GlobeToggle';
import EventCard from '../components/map-ui/EventCard';
import IntroOverlay from '../intro/IntroOverlay';
import { useRewindYears } from '../api/rewind';
import NightRadio from '../radio/NightRadio';
import OfflineBanner from '../components/feedback/OfflineBanner';
import TopProgress from '../components/feedback/TopProgress';
import { hasSeenIntro, markIntroSeen, shouldShowIntro, startModeFor } from '../intro/introState';
import track, { EVENTS } from '../analytics/track';
import { useGeolocation } from '../hooks/useGeolocation';
import Panel from './Panel';
import GoingSheet from './events/GoingSheet';
import JoinSheet from '../components/events/JoinSheet';
import ShellTopBar from './ShellTopBar';
import useMapUrlState, { nextSearch } from './useMapUrlState';
import { usePeopleAreas, usePeopleDots, usePeopleStats } from '../api/people';
import { inShade, peopleGeoJSON, withAreaFaces, withMatchPriority } from '../map/people/data';
import { byPriority, inBounds, nearestTo } from '../map/people/list';
import { PEOPLE } from '../map/people/config';
import { nearestPeople, nearestPlans, recenterText, viewCenter } from '../map/recenter';
import { matchApi } from '../api/match';
import { canOpenProfiles, claimTarget } from './people/claim';
import useLiveNotifications from '../realtime/useLiveNotifications';
import PeopleHud from './people/PeopleHud';
import PersonPreview from './people/PersonPreview';
import GlobeTips from './people/GlobeTips';
import { tipsSeen } from './people/tips';
// The area list brings a virtualiser; load it when an area is opened.
const AreaSheet = lazy(() => import('./people/AreaSheet'));
const ListSheet = lazy(() => import('./people/ListSheet'));

// Panels that belong to the events globe (Phase 11): they switch the map to Events and keep it
// visible (no backdrop), since the place matters.
const EVENT_SECTIONS = ['plans', 'e', 'g', 'roulette'];
// Where the opening's choices lead, besides the two globes.
const INTRO_PAGES = { build: '/build', chaar: '/chaar', rewind: '/rewind?from=intro', sky: '/sky' };
// Pages that cover the whole screen and draw themselves; the map chrome sleeps behind them.
const FULL_SECTIONS = ['rewind', 'room', 'u', 'sky', 'build', 'chaar', 'quiz', 'q', 'v'];
// Account creation and the welcome boxes open as a box in the middle of the screen on desktop
// (Phase 36); phones keep the bottom sheet.
const CENTER_SECTIONS = ['login', 'onboarding', 'welcome'];
// The centred box's accent: the shade being welcomed, amber for the events welcome, else pink.
const BOX_ACCENT = {
  music: 'var(--noir-people)',
  film: 'var(--noir-live)',
  books: 'var(--noir-events)',
  events: 'var(--noir-events)',
};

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
  priceNote: event.price?.note || '',
  lng: event.location?.coordinates?.[0],
  lat: event.location?.coordinates?.[1],
  goingCount: event.interestCount || 0,
});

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
  roulette: 'Weekend Roulette',
  onboarding: 'Fill your first shade',
  welcome: 'Welcome',
  stats: 'Delhi’s top picks',
  me: 'Your account',
  saved: 'Saved events',
  u: 'Profile',
  shades: 'Shade editor',
  connections: 'Connections',
  notifications: 'Notifications',
  i: 'Interlinked test',
  base: '/b/',
  events: 'Submit an event',
  plans: 'Catalogue',
  e: 'Event',
  g: 'Organising group',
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
  // People needs an account (Phase 23): a visitor only ever sees the Events globe.
  const isAuthed = useSelector((state) => state.auth.isAuthenticated);
  const {
    mode,
    shade,
    event: eventId,
    when,
    types,
    price,
    person: personId,
    area: areaId,
    list,
    setMode,
    setShade,
    setEvent,
    setWhen,
    setTypes,
    setPrice,
    clearEventFilters,
    setPerson,
    setArea,
    setList,
    finishIntro,
    search,
  } = useMapUrlState({ signedIn: isAuthed });
  useLiveNotifications();
  const user = useSelector((state) => state.auth.user);
  const selfId = user?._id || null;
  const [now, setNow] = useState(() => new Date());
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterStep, setFilterStep] = useState(0);
  const [scrubDay, setScrubDay] = useState(() => dayKey(new Date()));
  const [zoomedOut, setZoomedOut] = useState(false);
  const [zoomLevel, setZoomLevel] = useState('ncr');
  // First-visit intro over the globe (spec §16); replayed from Settings with ?intro=1.
  const [introOpen, setIntroOpen] = useState(() => shouldShowIntro(location, hasSeenIntro()));
  const [people, setPeople] = useState(null);
  const geo = useGeolocation();
  // Several plans at one place: the ids of the venue whose list is open (Phase 11).
  const [venueIds, setVenueIds] = useState(null);
  const controlsRef = useRef(null);
  const pageRef = useRef(null);
  const filtersRef = useRef(null);
  const { theme, mode: themeMode, setMode: setThemeMode, clock } = useTimeTheme();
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
  const queryClient = useQueryClient();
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
    () => peopleGeoJSON(peopleInShade, { selfId, shade }),
    [peopleInShade, selfId, shade],
  );
  // Each area's taste label shows a few faces of the people there (Phase 38a).
  const areasWithFaces = useMemo(
    () => withAreaFaces(areasQuery.data, peopleInShade, PEOPLE.faceStack),
    [areasQuery.data, peopleInShade],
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
        // Events are social plans, not shades (Phase 11): no shade filter in Events mode.
        if (types.length && !types.includes(String(event.type?._id))) return false;
        if (price && (event.price?.kind || 'unknown') !== price) return false;
        if (!filterTime) return true;
        const time = filterTime.getTime();
        const start = new Date(event.startsAt).getTime();
        const end = new Date(event.endsAt).getTime();
        return start <= time + 60 * 60 * 1000 && end >= time;
      }),
    [allEvents, filterTime, types, price],
  );

  // The open card is whatever ?event= points at, so links and Back work. A link to an event
  // outside the selected window (/e/:id, a saved plan) is fetched on its own (spec §13).
  // "Quiet here" / "No plans here" (Phase 10): when the settled view at city zoom has nobody (other
  // than you) or no plan matching the filters, a pill names the nearest ones and takes you there.
  // Worked out when the camera settles or the filters change, never during movement (spec §17);
  // nothing when there is nowhere to go (the empty-state messages cover that), at globe zoom (the
  // Delhi button covers that) or while a sheet, card or list is open.
  const recenterTarget = useMemo(() => {
    if (!viewBounds || zoomedOut || introOpen) return null;
    if (personId || areaId || list || eventId || venueIds) return null;
    const center = viewCenter(viewBounds);
    if (peopleMode) {
      if (!others.length || others.some(inBounds(viewBounds))) return null;
      return nearestPeople(others, center);
    }
    if (eventsMode) {
      if (!events.length || events.some(inBounds(viewBounds))) return null;
      return nearestPlans(events, center);
    }
    return null;
  }, [
    viewBounds,
    zoomedOut,
    introOpen,
    personId,
    areaId,
    list,
    eventId,
    venueIds,
    peopleMode,
    eventsMode,
    others,
    events,
  ]);
  // Appear only after a short quiet moment, so panning across a gap doesn't flash it; go at once.
  const [recenterShown, setRecenterShown] = useState(null);
  useEffect(() => {
    if (!recenterTarget) {
      setRecenterShown(null);
      return undefined;
    }
    // Already showing (still panning through empty space): update its words and arrow at once.
    setRecenterShown((shown) => (shown ? recenterTarget : shown));
    const timer = window.setTimeout(() => setRecenterShown(recenterTarget), 500);
    return () => window.clearTimeout(timer);
  }, [recenterTarget]);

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

  // Filters on the globe (Phase 11): the badge on the Plans button counts them.
  const filterCount =
    types.length + (price ? 1 : 0) + (filterOpen ? 1 : 0) + (when !== 'upcoming' ? 1 : 0);
  const clearFilters = useCallback(() => {
    clearEventFilters();
    setFilterOpen(false);
  }, [clearEventFilters]);
  // Only the kinds of plan that have something coming up (admin-made types; Phase 11). Ones
  // already picked stay, so they can be turned off.
  const typeOptions = useMemo(
    () => (typeQuery.data || []).filter((t) => t.upcoming > 0 || types.includes(String(t._id))),
    [typeQuery.data, types],
  );
  const openPlans = useCallback(
    (tab) =>
      navigate({
        pathname: '/plans',
        search: `${search}${tab ? `${search ? '&' : '?'}tab=${tab}` : ''}`,
      }),
    [navigate, search],
  );
  // Near me (Phase 11): ask for the location once, then frame you and the nearest one or two
  // plans and list them by distance. The location stays on the device.
  const pendingNearRef = useRef(null);
  const runNearMe = useCallback(
    (coords, { openList }) => {
      setEvent(null);
      const frame = nearMeFrame(events, coords);
      if (frame.bounds) controlsRef.current?.fitToBounds(frame.bounds);
      else controlsRef.current?.flyToLocation();
      if (openList) openPlans('near');
    },
    [events, setEvent, openPlans],
  );
  const nearMe = useCallback(
    ({ openList = true } = {}) => {
      if (geo.coords) return runNearMe(geo.coords, { openList });
      pendingNearRef.current = { openList };
      geo.request();
      if (openList) openPlans('near');
      return undefined;
    },
    [geo, runNearMe, openPlans],
  );
  useEffect(() => {
    if (!geo.coords || !pendingNearRef.current) return;
    const pending = pendingNearRef.current;
    pendingNearRef.current = null;
    runNearMe(geo.coords, { openList: false });
    if (pending.openList && location.pathname !== '/plans') openPlans('near');
  }, [geo.coords, runNearMe, openPlans, location.pathname]);
  useEffect(() => {
    if (geo.error) pendingNearRef.current = null;
  }, [geo.error]);

  const handleOpenEvent = useCallback(
    (event) => {
      // A sign for several plans at one place opens their list (Phase 11).
      if (Number(event?.venueCount) > 1) {
        setEvent(null);
        setVenueIds(String(event.venueIds || '').split(','));
        return;
      }
      setVenueIds(null);
      if (event?.id) track(EVENTS.EVENT_OPENED, { from: 'map', mode: 'events' });
      setEvent(event?.id || null);
    },
    [setEvent],
  );
  const venueEvents = useMemo(
    () => (venueIds ? allEvents.filter((e) => venueIds.includes(e.id)) : []),
    [venueIds, allEvents],
  );
  useEffect(() => {
    if (!eventsMode) setVenueIds(null);
  }, [eventsMode]);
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
    if (hadDotRef.current === false && hasDot) {
      track(EVENTS.DOT_CLAIMED);
      // The dot just lit: re-read the globe's people now (the server dropped its own cache when the
      // shade or location was saved) instead of after the 1 to 2 minute freshness window.
      queryClient.invalidateQueries({ queryKey: ['people'] });
    }
    hadDotRef.current = hasDot;
  }, [user, queryClient]);
  // "Your dot lights up" (Phase 36): the welcome box hands over with { lightDot: true }. Once the
  // globe has the new dot (the people query was just refreshed), fly there and pulse it; with no
  // dot (no area yet) there is nothing to light. The state is cleared either way.
  const lightDotAsked = Boolean(location.state?.lightDot) && !outlet && peopleMode;
  useEffect(() => {
    if (!lightDotAsked || dotsQuery.isFetching) return;
    if (selfDot) controlsRef.current?.lightDot?.([selfDot.lng, selfDot.lat]);
    navigate(
      { pathname: location.pathname, search: location.search },
      { replace: true, state: null },
    );
  }, [lightDotAsked, dotsQuery.isFetching, selfDot, navigate, location.pathname, location.search]);
  // First-run tips (Phase 36): once per device, for a signed-in person on the People globe when
  // nothing else is open.
  const [tipsOpen, setTipsOpen] = useState(() => !tipsSeen());
  const showTips =
    tipsOpen &&
    isAuthed &&
    peopleMode &&
    !introOpen &&
    !outlet &&
    !personId &&
    !areaId &&
    !list &&
    !lightDotAsked;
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
    setPeople(null); // the "Who's going" list goes with the card it belongs to
    if (personId) setPerson(null);
    else if (areaId) setArea(null);
    else if (list) setList(null);
    if (eventId) setEvent(null);
    setVenueIds(null);
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
  }, [eventId, setEvent, personId, setPerson, areaId, setArea, list, setList]);
  // The list belongs to one event: another event (or none) means it's stale.
  useEffect(() => {
    setPeople(null);
  }, [eventId]);
  const replayIntro = new URLSearchParams(location.search).get('intro') === '1';
  useEffect(() => {
    if (replayIntro) setIntroOpen(true);
  }, [replayIntro]);
  // The sign-in sheet with the "find your people" banner, for a visitor who asks for People.
  const askForPeople = useCallback(() => {
    track(EVENTS.GATE_SHOWN, { reason: 'account' });
    navigate(`/login?reason=people&next=${encodeURIComponent('/')}`);
  }, [navigate]);
  const handleIntroDone = useCallback(
    ({ choice, skipped }) => {
      markIntroSeen();
      const start = startModeFor(choice);
      track(EVENTS.INTRO_COMPLETED, { skipped, mode: start });
      setIntroOpen(false);
      // These open their own full-screen page; the events globe stays behind.
      if (INTRO_PAGES[choice] && !skipped) {
        finishIntro('events');
        navigate(INTRO_PAGES[choice]);
        return;
      }
      if (start === 'people' && !isAuthed) {
        finishIntro('events');
        askForPeople();
        return;
      }
      // Chose Events (not Skip): a welcome box with the kinds of plan coming up (Phase 36).
      if (start === 'events' && !skipped) {
        navigate(
          {
            pathname: '/welcome/events',
            search: nextSearch(new URLSearchParams(location.search), {
              mode: 'events',
              shade: 'all',
              intro: null,
              event: null,
            }),
          },
          { replace: true },
        );
        return;
      }
      finishIntro(start);
    },
    [finishIntro, isAuthed, askForPeople, navigate, location.search],
  );
  // While a visitor sits on the "find your people" sheet the toggle already reads People and the
  // globe is veiled; closing the sheet without signing in puts the toggle back on Events.
  const peopleGate =
    !isAuthed &&
    location.pathname === '/login' &&
    new URLSearchParams(location.search).get('reason') === 'people';
  // A link that asks for People (?mode=people) reaches a visitor as the sign-in sheet.
  const askedForPeople = new URLSearchParams(location.search).get('mode') === 'people';
  useEffect(() => {
    if (!isAuthed && askedForPeople && location.pathname === '/') askForPeople();
  }, [isAuthed, askedForPeople, location.pathname, askForPeople]);
  const signIn = useCallback(
    () =>
      navigate(
        `/login?next=${encodeURIComponent(
          EVENT_SECTIONS.includes(location.pathname.split('/')[1])
            ? `${location.pathname}${search}`
            : `/${search}`,
        )}`,
      ),
    [navigate, search, location.pathname],
  );
  // "I'm in" (Phase 28): Shades only lists plans, so joining opens a box with where to officially
  // join (the event's link, the group's links). A visitor gets the box too, to log in from.
  const [joining, setJoining] = useState(null);
  const closeJoin = useCallback(() => setJoining(null), []);
  const handleInterest = useCallback(
    async (event) => {
      if (!isAuthed) {
        setJoining(event);
        return undefined;
      }
      try {
        const result = await eventsApi.toggleInterest(event.id);
        if (result.interested) setJoining(event);
        else toast.success('Removed from the list');
        refetchEvents();
      } catch {
        toast.error('Could not update your plans. Try again.');
      }
      return undefined;
    },
    [refetchEvents, isAuthed],
  );
  const closePeople = useCallback(() => setPeople(null), []);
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
  // The dice (Phase 22): the open plan goes away at once, a "Picking a plan" loader shows while the
  // globe flies, and the new plan opens on arrival. Never the plan that was just open.
  const [rolling, setRolling] = useState(false);
  const rollTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(rollTimer.current), []);
  const surprise = useCallback(() => {
    if (rolling) return;
    if (!events.length) {
      toast('No events found.');
      return;
    }
    const others = events.filter((e) => e.id !== eventId);
    const pool = others.length ? others : events;
    const selected = pool[Math.floor(Math.random() * pool.length)];
    handleCloseCard();
    setRolling(true);
    window.clearTimeout(rollTimer.current);
    rollTimer.current = window.setTimeout(() => setRolling(false), 6000); // never stuck
    controlsRef.current?.surprise(selected, {
      onArrive: () => {
        window.clearTimeout(rollTimer.current);
        setRolling(false);
      },
    });
  }, [events, eventId, rolling, handleCloseCard]);

  // A panel opened from another panel (a profile from /b/) goes back to it; others close to the map.
  // Editing a shade is opened from the account page, so its cross goes back there, like Cancel did
  // (during onboarding there is no account page to return to, so it closes to the map).
  const backTo = location.state?.backTo;
  const editingShade =
    location.pathname.startsWith('/shades/') &&
    location.pathname.endsWith('/edit') &&
    !location.search.includes('onboarding=1');
  const section = location.pathname.split('/')[1];
  // Rewind (Phase 40), Room (Phase 42) and the shooting-star sky (Phase 43) draw their own
  // full-screen layers; the map chrome sleeps behind them (and fades away for the sky).
  const skyOpen = section === 'sky';
  const rewindOpen = FULL_SECTIONS.includes(section);
  // Rewind's entry points show once at least one year has approved cards.
  const rewindYears = useRewindYears();
  const rewindReady = Boolean(rewindYears.data?.years?.some((y) => y.count > 0));
  const closePanel = useCallback(() => {
    if (backTo) navigate(-1);
    else if (editingShade) navigate('/room');
    // Closing the welcome box after the first shade is "Start exploring": light the dot.
    else if (section === 'welcome' && location.pathname !== '/welcome/events')
      navigate({ pathname: '/', search }, { state: { lightDot: true } });
    else navigate({ pathname: '/', search });
  }, [navigate, search, backTo, editingShade, section, location.pathname]);
  const centerBox = CENTER_SECTIONS.includes(section);
  const boxAccent = centerBox ? BOX_ACCENT[location.pathname.split('/')[2]] : undefined;
  const eventSection = EVENT_SECTIONS.includes(section);

  // Plans, an event and a group page live on the events globe (Phase 11): a shared /e/ link opens
  // straight into Events (no intro; that waits for People).
  useEffect(() => {
    if (eventSection && !eventsMode) setMode('events', { replace: true });
  }, [eventSection, eventsMode, setMode]);
  // The stats panel is about people (Phase 37): it opens on the People globe.
  const statsSection = section === 'stats';
  useEffect(() => {
    if (statsSection && eventsMode) setMode('people', { replace: true });
  }, [statsSection, eventsMode, setMode]);
  const openStats = useCallback(() => {
    if (!isAuthed) {
      askForPeople();
      return;
    }
    if (statsSection) {
      navigate({ pathname: '/', search });
      return;
    }
    navigate({
      pathname: '/stats',
      search: nextSearch(new URLSearchParams(search), { mode: null }),
    });
  }, [isAuthed, askForPeople, statsSection, navigate, search]);
  // Who picked one item: from the stats panel or an area's picks.
  const openItem = useCallback(
    (itemId) =>
      navigate({
        pathname: `/stats/item/${itemId}`,
        search: nextSearch(new URLSearchParams(search), { area: null, person: null, list: null }),
      }),
    [navigate, search],
  );
  // A person from a panel: close the panel, open their preview and fly to their dot.
  const openPersonFromPanel = useCallback(
    (person) => {
      navigate({
        pathname: '/',
        search: nextSearch(new URLSearchParams(search), { mode: null, person: person.id }),
      });
      controlsRef.current?.flyToPerson([person.lng, person.lat]);
    },
    [navigate, search],
  );
  const everyoneScored = useMemo(
    () => withMatchPriority(everyone || [], scores),
    [everyone, scores],
  );
  const peopleShell = useMemo(
    () => ({ everyone: everyoneScored, fetchScores, openPerson: openPersonFromPanel }),
    [everyoneScored, fetchScores, openPersonFromPanel],
  );

  // Panels can ask the globe to fly to an event; the map may still be loading, so retry briefly.
  const flyToEvent = useCallback((event) => {
    const coordinates = event?.location?.coordinates;
    if (!coordinates) return;
    let tries = 0;
    const go = () => {
      if (controlsRef.current?.flyToEvent) controlsRef.current.flyToEvent(coordinates);
      else if (tries++ < 40) window.setTimeout(go, 250);
    };
    go();
  }, []);

  // Leaving Events from an event panel (Plans, an event, a group) closes the panel first; otherwise
  // the panel would pull the map straight back to Events.
  const switchMode = useCallback(
    (next) => {
      if (next === 'people' && !isAuthed) {
        if (!peopleGate) askForPeople();
        return;
      }
      if (peopleGate && next === 'events') {
        // Changed their mind on the sign-in sheet: close it, back on Events.
        navigate({
          pathname: '/',
          search: nextSearch(new URLSearchParams(search), { mode: 'events' }),
        });
        return;
      }
      if (next !== 'events' && eventSection) {
        navigate({
          pathname: '/',
          search: nextSearch(new URLSearchParams(search), {
            mode: next,
            event: null,
            when: null,
            types: null,
            price: null,
            tab: null,
          }),
        });
        return;
      }
      setMode(next);
    },
    [eventSection, navigate, search, setMode, isAuthed, askForPeople, peopleGate],
  );

  const toggleTime = useCallback(() => {
    const next = !filterOpen;
    setFilterOpen(next);
    if (next) {
      // Start at "now" on today; at 6 pm on another day.
      const day = win.days.includes(todayKey) ? todayKey : win.days[0];
      setScrubDay(day);
      setFilterStep(day === todayKey ? Math.floor((now - istMidnight(day)) / 1_800_000) : 36);
    }
  }, [filterOpen, win, todayKey, now]);

  const eventsShell = useMemo(
    () => ({
      events,
      allEvents,
      loading: eventQuery.isPending,
      now,
      when,
      setWhen,
      types,
      setTypes,
      price,
      setPrice,
      typeOptions,
      filterCount,
      clearFilters,
      time: {
        open: filterOpen,
        toggle: toggleTime,
        scrubber: {
          value: filterStep,
          onChange: setFilterStep,
          day: scrubDay,
          days: win.days,
          onDay: setScrubDay,
          now,
        },
      },
      geo,
      nearMe,
      flyToEvent,
      handleInterest,
      handleSave,
      signIn,
      submissionsOn,
      search,
    }),
    [
      events,
      allEvents,
      eventQuery.isPending,
      now,
      when,
      setWhen,
      types,
      setTypes,
      price,
      setPrice,
      typeOptions,
      filterCount,
      clearFilters,
      filterOpen,
      toggleTime,
      filterStep,
      scrubDay,
      win.days,
      geo,
      nearMe,
      flyToEvent,
      handleInterest,
      handleSave,
      signIn,
      submissionsOn,
      search,
    ],
  );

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
            areas={areasWithFaces}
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
            onZoomLevelChange={setZoomLevel}
            controlsRef={controlsRef}
          />
        </Suspense>
      ) : (
        <MissingToken />
      )}
      <div className="noir-grain" aria-hidden="true" />
      {introOpen && (
        <IntroOverlay
          onStart={loadMapView}
          onDone={handleIntroDone}
          available={{ rewind: rewindReady }}
        />
      )}
      <OfflineBanner />
      <TopProgress />
      <div
        className={`map-chrome${skyOpen ? ' is-away' : ''}`}
        inert={introOpen || rewindOpen || undefined}
      >
        <ShellTopBar
          mode={peopleGate ? 'people' : mode}
          onMode={switchMode}
          shade={shade}
          onShade={setShade}
          clock={clock}
          theme={theme}
          themeMode={themeMode}
          onThemeMode={setThemeMode}
          onStats={openStats}
          rewindReady={rewindReady}
          statsOpen={statsSection}
        />
        <GlobeToggle
          level={zoomLevel}
          onToWorld={() => controlsRef.current?.flyToWorld()}
          onToDelhi={() => controlsRef.current?.flyToDelhi()}
        />
        <NightRadio
          // Phones: the People globe has its shade filter under the top bar; sit below it.
          low={mode === 'people'}
          onFlyTo={(pos) => controlsRef.current?.flyToPerson?.(pos)}
        />
        {/* Phones: Rewind sits in the round-button stack (the top bar is full there; Phase 40). */}
        {rewindReady && (
          <Link
            to="/rewind?from=topbar"
            className="map-locate map-stack-btn map-rewind surf"
            data-slot={peopleMode ? (selfDot ? 'people-dot' : 'people') : 'events'}
            aria-label="Rewind: India, year by year"
            title="Rewind"
          >
            <Rewind size={20} aria-hidden="true" />
          </Link>
        )}
        {/* Phones: shooting stars under Rewind (Phase 43); desktop has them in the top bar. */}
        <Link
          to="/sky"
          className="map-locate map-stack-btn map-sky surf"
          data-slot={peopleMode ? (selfDot ? 'people-dot' : 'people') : 'events'}
          style={{ '--stack-i': rewindReady ? 1 : 0 }}
          aria-label="Shooting stars over Delhi"
          title="Shooting stars"
        >
          <Sparkles size={20} aria-hidden="true" />
        </Link>

        {recenterShown &&
          (() => {
            const words = recenterText(recenterShown);
            // The arrow points at the target on screen: its compass bearing minus the map's.
            const turn = recenterShown.bearing - (viewBounds?.[4] || 0);
            return (
              <button
                type="button"
                className={`map-recenter surf is-${recenterShown.kind}`}
                aria-label={words.aria}
                title={words.aria}
                onClick={() => controlsRef.current?.recenter?.(recenterShown)}
              >
                <span className="map-recenter-lead">{words.lead}</span>
                <span className="map-recenter-dot" aria-hidden="true">
                  ·
                </span>
                <span className="map-recenter-what">{words.what}</span>
                <Navigation2
                  className="map-recenter-arrow"
                  size={14}
                  aria-hidden="true"
                  style={{ transform: `rotate(${turn}deg)` }}
                />
                <span className="map-recenter-far">{words.far}</span>
              </button>
            );
          })()}

        {peopleMode && selfDot && (
          // Zoom to your own dot (its place on the globe, never your exact location).
          <button
            type="button"
            className="map-locate map-mydot surf"
            aria-label="Find my dot"
            title="Find my dot"
            onClick={() => controlsRef.current?.flyToPerson([selfDot.lng, selfDot.lat])}
          >
            <Crosshair size={20} aria-hidden="true" />
          </button>
        )}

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
          >
            {showTips && <GlobeTips onDone={() => setTipsOpen(false)} />}
          </PeopleHud>
        )}

        {eventsMode && (
          <>
            <button
              className="map-locate surf"
              type="button"
              aria-label="Plans near me"
              title="Plans near me"
              disabled={geo.loading}
              onClick={() => nearMe({ openList: true })}
            >
              <LocateFixed size={20} className={geo.loading ? 'is-locating' : undefined} />
            </button>
            <EventsDock
              dockRef={filtersRef}
              count={events.length}
              when={when}
              filterCount={filterCount}
              loading={eventQuery.isPending}
              rolling={rolling}
              onOpenPlans={() => openPlans()}
              onSurprise={surprise}
            />
            <VenueSheet
              events={venueEvents}
              now={now}
              onOpen={(e) => {
                setVenueIds(null);
                track(EVENTS.EVENT_OPENED, { from: 'map', mode: 'events' });
                setEvent(e.id);
              }}
              onClose={() => setVenueIds(null)}
            />
            <EventCard
              event={openEvent}
              onMore={(e) =>
                navigate({
                  pathname: `/e/${encodeURIComponent(e.id)}`,
                  search: nextSearch(new URLSearchParams(search), { event: null }),
                })
              }
              onClose={handleCloseCard}
              onGoing={handleInterest}
              onPeople={handlePeople}
              signedIn={isAuthed}
              onSignIn={signIn}
              onSave={handleSave}
              now={now}
            />
            {people && <GoingSheet people={people} search={search} onClose={closePeople} />}
            {joining && (
              <JoinSheet
                event={joining}
                signedIn={isAuthed}
                search={search}
                onClose={closeJoin}
                onSignIn={() => {
                  closeJoin();
                  signIn();
                }}
              />
            )}
            {eventQuery.isError && (
              <div className="map-toast surf">
                Events couldn’t load. Check that the backend is running.
              </div>
            )}
          </>
        )}
      </div>

      {rewindOpen ? (
        <MapControlsContext.Provider value={controlsRef}>{outlet}</MapControlsContext.Provider>
      ) : outlet ? (
        <MapControlsContext.Provider value={controlsRef}>
          <EventsContext.Provider value={eventsShell}>
            <PeopleContext.Provider value={peopleShell}>
              <Panel
                // One box from sign-in through onboarding to welcome: only its content changes.
                key={centerBox ? 'center' : section}
                label={PANEL_LABELS[section] || 'Panel'}
                onClose={closePanel}
                // Desktop: dim and blur the map behind page panels, Submit an event included (pin
                // dropping is admin-only now), but not the events panels (the place matters; Phase 11).
                backdrop={peopleGate ? 'heavy' : !eventSection}
                placement={centerBox ? 'center' : 'side'}
                accent={boxAccent}
                contentKey={location.pathname}
                // The submit form and the events panels leave the map visible on phones.
                initialSnap={section === 'events' || eventSection ? 'half' : 'full'}
              >
                {outlet}
              </Panel>
            </PeopleContext.Provider>
          </EventsContext.Provider>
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
              onOpenItem={openItem}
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
