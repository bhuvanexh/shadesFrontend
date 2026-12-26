import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Disc3,
  DoorOpen,
  Play,
  Rewind as RewindIcon,
  X,
} from 'lucide-react';
import {
  rewindLifeImageUrl,
  useRewindLife,
  useRewindPrices,
  useRewindYear,
  useRewindYears,
} from '../../api/rewind';
import track, { EVENTS } from '../../analytics/track';
import AppleMusicLink from '../../audio/AppleMusicLink';
import { audioPlayer, playStaticSweep, playTick } from '../../audio/player';
import { readSavedCrate } from '../build/starterCrate';
import useBackToGlobe from '../../shell/backToGlobe';
import StoryPlayer from './StoryPlayer';
import {
  CardSlide,
  EraDuelSlide,
  EraGuessSlide,
  HundredSlide,
  LifeIntroSlide,
  LifeOutroSlide,
  LifeStopSlide,
  PricesIntroSlide,
  SeriesSlide,
  YearIntroSlide,
  YearOutroSlide,
  YearPricesSlide,
} from './Slides';
import { adjacentPlayableYear, defaultPlayableYear, eraProfileFor } from './eraThemes';
import { lookFor, readBorn } from './rewindLogic';
import { useShareImage } from './useRewindActions';
import copy from './rewindCopy';
import './rewind.css';

const INTRO_LOOK = ['#0b0614', '#ff4f96'];
const OUTRO_LOOK = ['#12051a', '#3de8ff'];
const PRICE_LOOK = ['#0a1a12', '#a6ff4d'];

const Loading = () => (
  <div className="rw-loading" role="status">
    <RewindIcon className="rw-spin" size={28} aria-hidden="true" />
    <span className="sr-only">Loading</span>
  </div>
);

/** Odometer digits: each digit is a column of 0–9 that slides (transform only). */
const Odometer = ({ value }) => (
  <span className="rw-odo" aria-label={String(value)}>
    {String(value)
      .split('')
      .map((digit, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <span key={i} className="rw-odo-col" aria-hidden="true">
          <span
            className="rw-odo-strip"
            style={{ transform: `translateY(${-Number(digit) * 10}%)` }}
          >
            {'0123456789'.split('').map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
  </span>
);

// ---------- Home: Flagship Era Tapes Shelf (zero dead "Coming soon" chips) ----------

const Home = ({ onClose }) => {
  const navigate = useNavigate();
  const { data, isPending, isError } = useRewindYears();
  const years = useMemo(() => data?.years || [], [data]);
  const ready = useMemo(() => years.filter((y) => y.count > 0), [years]);
  const [year, setYear] = useState(null);
  const [crateCount] = useState(() => readSavedCrate().length);

  const selected = year ?? defaultPlayableYear(ready);
  const profile = eraProfileFor(selected);
  const prevPlayable = adjacentPlayableYear(ready, selected, -1);
  const nextPlayable = adjacentPlayableYear(ready, selected, 1);

  const move = (dir) => {
    const target = adjacentPlayableYear(ready, selected, dir);
    if (target) {
      playTick();
      setYear(target);
    }
  };

  const launchTape = (y) => {
    playStaticSweep();
    const p = eraProfileFor(y);
    if (p.anthem) {
      audioPlayer.play({ ...p.anthem, source: `rewind:${y}` });
    }
    navigate(`/rewind/${y}`);
  };

  return (
    <div className="rw-home" style={{ '--rw-era-accent': profile.accent }}>
      <header className="rw-home-top">
        <p className="rw-home-brand">
          <RewindIcon size={18} aria-hidden="true" /> {copy.title}
        </p>
        <button type="button" className="rw-icon" aria-label={copy.close} onClick={onClose}>
          <X size={20} />
        </button>
      </header>

      <section className="rw-dial" aria-label={copy.pickYear}>
        <p className="rw-era-kicker">{profile.badge}</p>
        {isPending ? (
          <Loading />
        ) : isError || !ready.length ? (
          <p className="rw-empty">{copy.emptyAll}</p>
        ) : (
          <>
            <div className="rw-dial-row">
              <button
                type="button"
                className="rw-icon is-big"
                disabled={!prevPlayable}
                aria-label={prevPlayable ? copy.prevYear(prevPlayable) : 'First available tape'}
                onClick={() => move(-1)}
              >
                <ArrowLeft size={22} />
              </button>
              <h1 className="rw-dial-year" style={{ color: profile.accent }}>
                <Odometer value={selected} />
              </h1>
              <button
                type="button"
                className="rw-icon is-big"
                disabled={!nextPlayable}
                aria-label={nextPlayable ? copy.nextYear(nextPlayable) : 'Last available tape'}
                onClick={() => move(1)}
              >
                <ArrowRight size={22} />
              </button>
            </div>

            <p className="rw-home-tagline">{profile.headline}</p>

            <div className="rw-strip is-centered" role="listbox" aria-label="Available era tapes">
              {ready.map((y) => {
                const ep = eraProfileFor(y.year);
                const active = y.year === selected;
                return (
                  <button
                    key={y.year}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className="rw-chip"
                    style={active ? { background: ep.accent, borderColor: ep.accent } : undefined}
                    onClick={() => {
                      playTick();
                      setYear(y.year);
                    }}
                  >
                    {y.year}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="rw-btn is-play"
              style={{ '--rw-accent': profile.accent }}
              onClick={() => launchTape(selected)}
            >
              <Play size={18} aria-hidden="true" /> Drop {selected} Tape (with sound)
            </button>
          </>
        )}
      </section>

      {ready.length > 1 && (
        <section className="rw-tapes-grid" aria-label="Era cassettes">
          {ready.map((y) => {
            const ep = eraProfileFor(y.year);
            return (
              <button
                key={y.year}
                type="button"
                className={`rw-tape-card${y.year === selected ? ' is-selected' : ''}`}
                style={{ '--tape-accent': ep.accent, '--tape-bg': ep.bg }}
                onClick={() => launchTape(y.year)}
              >
                <div className="rw-tape-top">
                  <span className="rw-tape-year">{y.year}</span>
                  <span className="rw-tape-count">{y.count} cuts</span>
                </div>
                <span className="rw-tape-badge">{ep.badge}</span>
                <p className="rw-tape-line">{ep.headline}</p>
                {ep.anthem && (
                  <span className="rw-tape-song">
                    <Disc3 size={12} aria-hidden="true" /> {ep.anthem.title}
                  </span>
                )}
              </button>
            );
          })}
        </section>
      )}

      {crateCount > 0 && (
        <button type="button" className="rw-tile is-crate" onClick={() => navigate('/build')}>
          <h2>
            <DoorOpen size={20} aria-hidden="true" /> {crateCount} kept{' '}
            {crateCount === 1 ? 'classic' : 'classics'} in your room crate
          </h2>
          <p>Step straight into your 3D Room with the songs & films you kept from Rewind →</p>
        </button>
      )}

      <button
        type="button"
        className="rw-tile is-prices"
        onClick={() => navigate('/rewind/prices')}
      >
        <h2>{copy.pricesCta}</h2>
        <p>{copy.pricesLine}</p>
      </button>
    </div>
  );
};

// ---------- Stories ----------

const YearStory = ({ year, onClose }) => {
  const navigate = useNavigate();
  const { data, isPending, isError } = useRewindYear(year);
  const years = useRewindYears();
  const ready = useMemo(() => (years.data?.years || []).filter((y) => y.count > 0), [years.data]);
  const [run, setRun] = useState(0);
  const [duelChoice, setDuelChoice] = useState(null);
  const [guessPick, setGuessPick] = useState(null);
  const [crateCount, setCrateCount] = useState(() => readSavedCrate().length);
  const [soundOn, setSoundOn] = useState(() => !audioPlayer.getState().muted);
  const quietRef = useRef(false);

  const eraProfile = useMemo(() => eraProfileFor(year), [year]);
  const prevPlayable = useMemo(() => adjacentPlayableYear(ready, year, -1), [ready, year]);
  const nextPlayable = useMemo(() => adjacentPlayableYear(ready, year, 1), [ready, year]);

  useEffect(() => {
    setDuelChoice(null);
    setGuessPick(null);
  }, [year, run]);

  const refreshCrate = useCallback(() => setCrateCount(readSavedCrate().length), []);

  const toggleSound = useCallback(() => {
    const next = !soundOn;
    setSoundOn(next);
    audioPlayer.setMuted(!next);
    // Unmuting never starts music on a loss or a tragedy.
    if (
      next &&
      !quietRef.current &&
      audioPlayer.getState().status !== 'playing' &&
      eraProfile.anthem
    )
      audioPlayer.play({ ...eraProfile.anthem, source: `rewind:${year}` });
  }, [soundOn, eraProfile, year]);

  const slides = useMemo(() => {
    if (!data) return [];
    const cards = data.cards || [];
    const list = [
      {
        key: 'intro',
        look: [eraProfile.bg, eraProfile.accent],
        duration: 3400,
        track: eraProfile.anthem,
        render: () => <YearIntroSlide year={year} count={cards.length} eraProfile={eraProfile} />,
      },
    ];

    cards.forEach((card, i) => {
      const quiet = card.type === 'loss' || card.type === 'tragedy';
      const cardSong =
        !quiet && (card.item?.kind === 'song' || card.type === 'song')
          ? {
              title: card.item?.title || card.title,
              subtitle: card.item?.creator || '',
              provider: card.item?.catalog?.provider,
              providerId: card.item?.catalog?.providerId,
            }
          : null;
      list.push({
        key: card.id,
        look: lookFor(card.type),
        duration: 6500,
        quiet,
        track: cardSong,
        render: () => <CardSlide card={card} index={i} onCrateChange={refreshCrate} />,
      });

      if (i === 2 && eraProfile.duel) {
        list.push({
          key: `duel-${year}`,
          look: [eraProfile.bg, eraProfile.accent],
          duration: 7500,
          render: () => (
            <EraDuelSlide
              year={year}
              duel={eraProfile.duel}
              picked={duelChoice}
              onPick={setDuelChoice}
            />
          ),
        });
      }
    });

    if (eraProfile.guess) {
      list.push({
        key: `guess-${year}`,
        look: ['#120f06', '#ffb547'],
        duration: 7500,
        render: () => (
          <EraGuessSlide
            year={year}
            guess={eraProfile.guess}
            picked={guessPick}
            onPick={setGuessPick}
          />
        ),
      });
    }

    if (Object.keys(data.prices || {}).length) {
      list.push({
        key: 'prices',
        look: PRICE_LOOK,
        duration: 5800,
        render: () => <YearPricesSlide year={year} prices={data.prices} />,
      });
    }

    list.push({
      key: 'outro',
      look: OUTRO_LOOK,
      interactive: true,
      render: () => (
        <YearOutroSlide
          year={year}
          eraProfile={eraProfile}
          prevYear={prevPlayable}
          nextYear={nextPlayable}
          duelChoice={duelChoice}
          guessPick={guessPick}
          crateCount={crateCount}
          onYear={(y) => {
            playStaticSweep();
            navigate(`/rewind/${y}`);
          }}
          onOpenRoom={() => {
            audioPlayer.stop();
            navigate('/build');
          }}
          onClose={onClose}
          onReplay={() => setRun((r) => r + 1)}
        />
      ),
    });
    return list;
  }, [
    data,
    year,
    eraProfile,
    prevPlayable,
    nextPlayable,
    duelChoice,
    guessPick,
    crateCount,
    refreshCrate,
    navigate,
    onClose,
  ]);

  const handleSlideChange = useCallback(
    (_idx, slide) => {
      if (!slide) return;
      quietRef.current = Boolean(slide.quiet);
      // Respectful silence on loss & tragedy diya slides.
      if (slide.quiet) {
        audioPlayer.pause();
        return;
      }
      // Each song plays once, named and linked on screen, then stops: Apple allows its previews to
      // promote a song, not to loop as a soundtrack (DECISIONS, 2026-12-25).
      if (soundOn && slide.track) audioPlayer.play({ ...slide.track, source: `rewind:${year}` });
    },
    [soundOn, year],
  );

  if (isPending) return <Loading />;
  if (isError || !data?.cards.length)
    return (
      <div className="rw-loading">
        <p className="rw-empty">{copy.emptyAll}</p>
        <button type="button" className="rw-btn" onClick={() => navigate('/rewind')}>
          {copy.pickYear}
        </button>
      </div>
    );
  return (
    <StoryPlayer
      key={`${year}-${run}`}
      label={`Rewind ${year}`}
      era={eraProfile.eraKey}
      soundOn={soundOn}
      onToggleSound={toggleSound}
      nowPlaying={<AppleMusicLink source="rewind:" withTitle className="rw-song" />}
      onSlideChange={handleSlideChange}
      slides={slides}
      onClose={onClose}
      onFinish={() => {
        track(EVENTS.REWIND_STORY, { kind: 'year', finished: true });
        if (nextPlayable) navigate(`/rewind/${nextPlayable}`);
        else onClose();
      }}
    />
  );
};

// Kept intact for existing shared `/rewind/life?born=` links & tests.
const LifeStory = ({ onClose }) => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const born = Number(params.get('born')) || readBorn();
  const { data, isPending, isError } = useRewindLife(Number.isInteger(born) ? born : null);
  const { share, busy } = useShareImage();

  useEffect(() => {
    if (!born) navigate('/rewind', { replace: true });
  }, [born, navigate]);

  const slides = useMemo(() => {
    if (!data) return [];
    return [
      {
        key: 'intro',
        look: INTRO_LOOK,
        duration: 3000,
        render: () => <LifeIntroSlide born={data.born} />,
      },
      ...data.stops.map((stop, i) => ({
        key: `stop-${stop.year}`,
        look: lookFor(stop.cards[0]?.type),
        duration: 6000,
        render: () => <LifeStopSlide stop={stop} index={i} />,
      })),
      {
        key: 'outro',
        look: OUTRO_LOOK,
        interactive: true,
        render: () => (
          <LifeOutroSlide
            sharing={busy}
            onShare={() =>
              share({
                url: rewindLifeImageUrl(data.born),
                filename: `shades-rewind-life-${data.born}.png`,
                text: 'My life in Rewind',
                link: `${window.location.origin}/rewind/life?born=${data.born}`,
                card: 'rewind_life',
              })
            }
            onAnyYear={() => navigate('/rewind')}
            onClose={onClose}
          />
        ),
      },
    ];
  }, [data, busy, share, navigate, onClose]);

  if (!born || isPending) return <Loading />;
  if (isError || !data)
    return (
      <div className="rw-loading">
        <p className="rw-empty">{copy.emptyAll}</p>
      </div>
    );
  return (
    <StoryPlayer
      label={copy.lifeCta}
      slides={slides}
      onClose={onClose}
      onFinish={() => {
        track(EVENTS.REWIND_STORY, { kind: 'life', finished: true });
        onClose();
      }}
    />
  );
};

const PricesStory = ({ onClose }) => {
  const { data, isPending } = useRewindPrices();
  const years = useRewindYears();
  const nowYear = years.data?.last ?? 2026;
  const born = readBorn();

  const slides = useMemo(() => {
    if (!data) return [];
    const series = Object.entries(data.series).filter(([, s]) => s.points.length >= 2);
    const petrol = data.series.petrol_delhi?.points || [];
    const thenYear = born && petrol.some((p) => p.year === born) ? born : petrol[0]?.year;
    const list = [
      { key: 'intro', look: INTRO_LOOK, duration: 3000, render: () => <PricesIntroSlide /> },
      ...series.map(([id, s]) => ({
        key: id,
        look: PRICE_LOOK,
        duration: 7000,
        render: () => <SeriesSlide series={s} />,
      })),
    ];
    if (thenYear && petrol.some((p) => p.year === nowYear) && thenYear !== nowYear)
      list.push({
        key: 'hundred',
        look: ['#1d0d05', '#ff8a3d'],
        duration: 6500,
        interactive: true,
        render: () => <HundredSlide points={petrol} year={thenYear} nowYear={nowYear} />,
      });
    return list;
  }, [data, born, nowYear]);

  if (isPending) return <Loading />;
  if (slides.length < 2)
    return (
      <div className="rw-loading">
        <p className="rw-empty">{copy.emptyAll}</p>
      </div>
    );
  return (
    <StoryPlayer
      label={copy.pricesCta}
      slides={slides}
      onClose={onClose}
      onFinish={() => {
        track(EVENTS.REWIND_STORY, { kind: 'prices', finished: true });
        onClose();
      }}
    />
  );
};

const RewindPage = () => {
  const navigate = useNavigate();
  const rest = useParams()['*'] || '';
  const toGlobe = useBackToGlobe();
  const close = () => {
    audioPlayer.stop();
    toGlobe();
  };
  const backToShelf = () => {
    audioPlayer.stop();
    navigate('/rewind');
  };
  const opened = useRef(false);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const from = new URLSearchParams(window.location.search).get('from');
    track(EVENTS.REWIND_OPENED, { from: ['intro', 'topbar'].includes(from) ? from : 'link' });
  }, []);

  // Leaving: stop, and give the sound back (muting Rewind must not mute rooms and the radio).
  useEffect(
    () => () => {
      audioPlayer.stop();
      audioPlayer.setMuted(false);
    },
    [],
  );

  let view;
  if (rest === '' || rest === '/') view = <Home onClose={close} />;
  else if (rest === 'life') view = <LifeStory onClose={backToShelf} />;
  else if (rest === 'prices') view = <PricesStory onClose={backToShelf} />;
  else if (/^\d{4}$/.test(rest))
    view = <YearStory key={rest} year={Number(rest)} onClose={backToShelf} />;
  else view = <Home onClose={close} />;

  return (
    <div className="rewind-layer" role="dialog" aria-modal="true" aria-label="Rewind">
      {view}
    </div>
  );
};

export default RewindPage;
