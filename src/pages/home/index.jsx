import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import MapView, { MAPBOX_TOKEN } from '../../map/MapView';
import { buildSampleEvents } from '../../map/data/sampleEvents';
import visible from '../../map/visibility';
import useTimeTheme from '../../theme/useTimeTheme';
import ClockHud from '../../components/map-ui/ClockHud';
import ThemeDial from '../../components/map-ui/ThemeDial';
import AccountButton from '../../components/map-ui/AccountButton';
import VibePicker from '../../components/map-ui/VibePicker';
import TimeScrubber from '../../components/map-ui/TimeScrubber';
import GlobeToggle from '../../components/map-ui/GlobeToggle';
import EventCard from '../../components/map-ui/EventCard';
import IntroOverlay from '../../components/map-ui/IntroOverlay';
import '../../theme/tokens.css';

const roundTime = (date) => new Date(Math.round(date.getTime() / 1800000) * 1800000);
const MissingToken = () => <div className="map-fail"><div><h1>The map needs a key</h1><p>Add <code>VITE_MAPBOX_TOKEN</code> to <code>frontend/.env</code> and restart the dev server.</p><p>Get a public token at mapbox.com and restrict it by URL before shipping.</p></div></div>;

const Home = () => {
  const navigate = useNavigate();
  const isAuthed = useSelector((state) => state.auth.isAuthenticated);
  const [nowTime, setNowTime] = useState(() => new Date());
  const [baseTime, setBaseTime] = useState(() => roundTime(new Date()));
  const [step, setStep] = useState(0);
  const [mapTime, setMapTime] = useState(() => new Date());
  const [vibe, setVibe] = useState(null);
  const [openEvent, setOpenEvent] = useState(null);
  const [zoomedOut, setZoomedOut] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const controlsRef = useRef(null);
  const rafRef = useRef(null);
  const effectiveTime = useMemo(() => step === 0 ? nowTime : new Date(baseTime.getTime() + step * 1800000), [baseTime, nowTime, step]);
  const { theme, mode, setMode, clock } = useTimeTheme(effectiveTime);
  const allEvents = useMemo(() => buildSampleEvents(), []);
  const events = useMemo(() => visible(allEvents, mapTime, vibe), [allEvents, mapTime, vibe]);
  const count = useMemo(() => visible(allEvents, effectiveTime, vibe).length, [allEvents, effectiveTime, vibe]);

  useEffect(() => {
    const tick = () => {
      const now = new Date(); const base = roundTime(now);
      setNowTime(now); setBaseTime(base);
      if (step > 0) setMapTime(new Date(base.getTime() + step * 1800000));
      else setMapTime((previous) => Math.floor(previous.getTime() / 120000) !== Math.floor(now.getTime() / 120000) ? now : previous);
    };
    const timer = window.setInterval(tick, 20000);
    return () => window.clearInterval(timer);
  }, [step]);
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const changeStep = (value) => {
    setStep(value);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => setMapTime(value === 0 ? nowTime : new Date(baseTime.getTime() + value * 1800000)));
  };
  const handleOpenEvent = useCallback((event) => setOpenEvent(event), []);
  const handleCloseCard = useCallback(() => {
    setOpenEvent(null);
    document.querySelectorAll('.sign-wrap.hot').forEach((node) => node.classList.remove('hot'));
  }, []);
  const handleIntroPlay = useCallback((duration) => {
    setIntroVisible(true);
    window.setTimeout(() => setIntroVisible(false), 1300 + Math.min(duration, 6000) / 3);
  }, []);
  const handleGoing = useCallback((event) => {
    if (!isAuthed) { navigate('/login?next=/'); return; }
    toast('Plans are coming soon');
  }, [isAuthed, navigate]);
  const surprise = useCallback(() => {
    const choices = visible(allEvents, effectiveTime, vibe);
    if (!choices.length) { toast('Nothing on at this time. Slide ahead?'); return; }
    const selected = choices[Math.floor(Math.random() * choices.length)];
    const [lng, lat] = selected.location.coordinates;
    const starts = new Date(selected.startsAt).getTime();
    const ends = new Date(selected.endsAt || starts + 10800000).getTime();
    const event = { ...selected, lng, lat, priceKind: selected.price?.kind, priceAmount: selected.price?.amountInr ?? -1,
      isLive: starts <= effectiveTime.getTime() && effectiveTime.getTime() < ends };
    setOpenEvent(null);
    controlsRef.current?.surprise(event);
  }, [allEvents, effectiveTime, vibe]);

  if (!MAPBOX_TOKEN) return <MissingToken />;
  return <div className="map-page">
    <MapView events={events} effectiveTime={mapTime.getTime()} theme={theme} onOpenEvent={handleOpenEvent} onCloseCard={handleCloseCard}
      onIntroPlay={handleIntroPlay} onZoomedOutChange={setZoomedOut} controlsRef={controlsRef} />
    <div className="map-chrome">
      <IntroOverlay theme={theme} visible={introVisible} />
      <ClockHud clock={clock} theme={theme} mode={mode} />
      <ThemeDial mode={mode} onChange={setMode} />
      <AccountButton />
      <GlobeToggle zoomedOut={zoomedOut} onToWorld={() => controlsRef.current?.flyToWorld()} onToDelhi={() => controlsRef.current?.flyToDelhi()} />
      <div className="map-filters"><VibePicker active={vibe} onChange={(next) => { setVibe(next); setOpenEvent(null); }} />
        <TimeScrubber value={step} onChange={changeStep} time={effectiveTime} count={count} onSurprise={surprise} />
      </div>
      <EventCard event={openEvent} onClose={handleCloseCard} onGoing={handleGoing} now={effectiveTime} />
    </div>
  </div>;
};
export default Home;
