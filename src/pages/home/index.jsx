import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

import MapView, { MAPBOX_TOKEN } from '../../map/MapView';
import { buildSampleEvents } from '../../map/data/sampleEvents';
import { filterEvents } from '../../map/timeWindows';
import useTimeTheme from '../../theme/useTimeTheme';

import ClockHud from '../../components/map-ui/ClockHud';
import ThemeDial from '../../components/map-ui/ThemeDial';
import AccountButton from '../../components/map-ui/AccountButton';
import ShadeChips from '../../components/map-ui/ShadeChips';
import TimeFilter from '../../components/map-ui/TimeFilter';
import GlobeToggle from '../../components/map-ui/GlobeToggle';
import EventCard from '../../components/map-ui/EventCard';
import IntroOverlay from '../../components/map-ui/IntroOverlay';

import '../../theme/tokens.css';
import '../../components/map-ui/map-ui.css';

/** Shown instead of a blank canvas when the token is absent. */
const MissingToken = () => (
  <div className="map-fail">
    <div>
      <h1>The map needs a key</h1>
      <p>
        Add <code>VITE_MAPBOX_TOKEN</code> to <code>frontend/.env</code> and restart the dev
        server.
      </p>
      <p>
        Get a public token (<code>pk.…</code>) at mapbox.com, and restrict it by URL before
        shipping.
      </p>
    </div>
  </div>
);

const Home = () => {
  const navigate = useNavigate();
  const isAuthed = useSelector((s) => s.auth.isAuthenticated);
  const { theme, mode, setMode, clock } = useTimeTheme();

  const [shade, setShade] = useState('all');
  const [timeFilter, setTimeFilter] = useState('tonight');
  const [openEvent, setOpenEvent] = useState(null);
  // Only the threshold, not the raw zoom — MapView reports this on change, so a
  // 4-second flyTo does not re-render the page on every animation frame.
  const [zoomedOut, setZoomedOut] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);

  const controlsRef = useRef(null);

  // Sample data is generated once per mount against the current clock. Phase 3
  // replaces this with a useEvents() query; the shape is already the API's.
  const allEvents = useMemo(() => buildSampleEvents(), []);

  // `now` is captured per filter change rather than ticking, so the visible set does
  // not shuffle under the user's finger mid-interaction.
  const now = useMemo(() => new Date(), [timeFilter]);

  const events = useMemo(
    () => filterEvents(allEvents, { shade, filter: timeFilter }, now),
    [allEvents, shade, timeFilter, now],
  );

  // Changing a filter invalidates whatever is open — that event may no longer be
  // on the map at all.
  useEffect(() => {
    setOpenEvent(null);
  }, [shade, timeFilter]);

  const handleOpenEvent = useCallback((props) => setOpenEvent(props), []);
  const handleCloseCard = useCallback(() => setOpenEvent(null), []);

  const handleIntroPlay = useCallback((duration) => {
    setIntroVisible(true);
    // Fade the title card partway through the flight, so it clears before arrival.
    window.setTimeout(() => setIntroVisible(false), 1300 + Math.min(duration, 6000) / 3);
  }, []);

  const handleGoing = useCallback(
    (event) => {
      if (!isAuthed) {
        navigate('/login?next=/');
        return;
      }
      // Real persistence is Phase 3 (POST /events/:id/going).
      toast('Plans are coming soon');
    },
    [isAuthed, navigate],
  );

  if (!MAPBOX_TOKEN) return <MissingToken />;

  return (
    <div className="map-page">
      <MapView
        events={events}
        theme={theme}
        onOpenEvent={handleOpenEvent}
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

        <div className="map-filters">
          <TimeFilter active={timeFilter} onChange={setTimeFilter} now={now} />
          <ShadeChips active={shade} onChange={setShade} />
        </div>

        <GlobeToggle
          zoomedOut={zoomedOut}
          onToWorld={() => controlsRef.current?.flyToWorld()}
          onToDelhi={() => controlsRef.current?.flyToDelhi()}
        />

        <EventCard
          event={openEvent}
          onClose={handleCloseCard}
          onGoing={handleGoing}
          now={now}
        />
      </div>
    </div>
  );
};

export default Home;
