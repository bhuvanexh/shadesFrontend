import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Play, Rewind as RewindIcon, X } from 'lucide-react';
import {
  rewindLifeImageUrl,
  useRewindLife,
  useRewindPrices,
  useRewindYear,
  useRewindYears,
} from '../../api/rewind';
import track, { EVENTS } from '../../analytics/track';
import StoryPlayer from './StoryPlayer';
import {
  CardSlide,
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
import { lookFor, readBorn, saveBorn } from './rewindLogic';
import { useShareImage } from './useRewindActions';
import copy from './rewindCopy';
import './rewind.css';

// Rewind (Phase 40, spec §11.5): a full-screen layer over the map (the one map stays loaded
// behind it). Routes: /rewind (pick a year, your life, prices), /rewind/:year, /rewind/life?born=,
// /rewind/prices. Public, no account.

const INTRO_LOOK = ['#0b0614', '#ff4f96'];
const OUTRO_LOOK = ['#12051a', '#3de8ff'];
const PRICE_LOOK = ['#0a1a12', '#a6ff4d'];

const Loading = () => (
  <div className="rw-loading" role="status">
    <RewindIcon className="rw-spin" size={28} aria-hidden="true" />
    <span className="sr-only">Loading</span>
  </div>
);

// ---------- Home: the year dial ----------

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

const Home = ({ onClose }) => {
  const navigate = useNavigate();
  const { data, isPending, isError } = useRewindYears();
  const years = useMemo(() => data?.years || [], [data]);
  const ready = years.filter((y) => y.count > 0);
  const [year, setYear] = useState(null);
  const [born, setBorn] = useState(() => readBorn() || '');
  const stripRef = useRef(null);
  const selected = year ?? ready[ready.length - 1]?.year ?? data?.last ?? 2026;
  const info = years.find((y) => y.year === selected);
  const playable = Boolean(info?.count);

  // Keep the chosen year's chip in view.
  useEffect(() => {
    const el = stripRef.current?.querySelector(`[data-year="${selected}"]`);
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [selected]);

  const move = (d) => {
    const i = years.findIndex((y) => y.year === selected);
    const next = years[i + d];
    if (next) setYear(next.year);
  };

  const bornNum = Number(born);
  const bornOk = Number.isInteger(bornNum) && bornNum >= 1940 && bornNum <= (data?.last || 2026);
  const goLife = (e) => {
    e.preventDefault();
    if (!bornOk) return;
    saveBorn(bornNum);
    navigate(`/rewind/life?born=${bornNum}`);
  };

  return (
    <div className="rw-home">
      <header className="rw-home-top">
        <p className="rw-home-brand">
          <RewindIcon size={18} aria-hidden="true" /> {copy.title}
        </p>
        <button type="button" className="rw-icon" aria-label={copy.close} onClick={onClose}>
          <X size={20} />
        </button>
      </header>

      <section className="rw-dial" aria-label={copy.pickYear}>
        <p className="rw-home-tagline">{copy.tagline}</p>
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
                aria-label={copy.prevYear(selected - 1)}
                onClick={() => move(-1)}
              >
                <ArrowLeft size={22} />
              </button>
              <h1 className={`rw-dial-year ${playable ? '' : 'is-off'}`}>
                <Odometer value={selected} />
              </h1>
              <button
                type="button"
                className="rw-icon is-big"
                aria-label={copy.nextYear(selected + 1)}
                onClick={() => move(1)}
              >
                <ArrowRight size={22} />
              </button>
            </div>
            <div className="rw-strip" ref={stripRef} role="listbox" aria-label={copy.pickYear}>
              {years.map((y) => (
                <button
                  key={y.year}
                  type="button"
                  role="option"
                  data-year={y.year}
                  aria-selected={y.year === selected}
                  className={`rw-chip ${y.count ? '' : 'is-off'}`}
                  onClick={() => setYear(y.year)}
                >
                  {y.year}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="rw-btn is-play"
              disabled={!playable}
              onClick={() => navigate(`/rewind/${selected}`)}
            >
              <Play size={18} aria-hidden="true" /> {playable ? copy.playYear(selected) : copy.soon}
            </button>
          </>
        )}
      </section>

      <form className="rw-tile is-life" onSubmit={goLife}>
        <h2>{copy.lifeCta}</h2>
        <p>{copy.lifeLine}</p>
        <div className="rw-born-row">
          <label className="sr-only" htmlFor="rw-born">
            {copy.bornLabel}
          </label>
          <input
            id="rw-born"
            className="rw-born"
            type="number"
            inputMode="numeric"
            min="1940"
            max={data?.last || 2026}
            placeholder="1998"
            value={born}
            onChange={(e) => setBorn(e.target.value.slice(0, 4))}
          />
          <button type="submit" className="rw-btn" disabled={!bornOk}>
            {copy.lifeGo}
          </button>
        </div>
        <p className="rw-hint">{copy.bornHint}</p>
      </form>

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
  const [run, setRun] = useState(0);
  const first = years.data?.first ?? 1995;
  const last = years.data?.last ?? 2026;

  const slides = useMemo(() => {
    if (!data) return [];
    const list = [
      {
        key: 'intro',
        look: INTRO_LOOK,
        duration: 3200,
        render: () => <YearIntroSlide year={year} count={data.cards.length} />,
      },
      ...data.cards.map((card, i) => ({
        key: card.id,
        look: lookFor(card.type),
        duration: 6500,
        render: () => <CardSlide card={card} index={i} />,
      })),
    ];
    if (Object.keys(data.prices || {}).length)
      list.push({
        key: 'prices',
        look: PRICE_LOOK,
        duration: 5500,
        render: () => <YearPricesSlide year={year} prices={data.prices} />,
      });
    list.push({
      key: 'outro',
      look: OUTRO_LOOK,
      interactive: true,
      render: () => (
        <YearOutroSlide
          year={year}
          first={first}
          last={last}
          onYear={(y) => navigate(`/rewind/${y}`)}
          onClose={onClose}
          onReplay={() => setRun((r) => r + 1)}
          onLife={() => navigate('/rewind')}
        />
      ),
    });
    return list;
  }, [data, year, first, last, navigate, onClose]);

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
      slides={slides}
      onClose={onClose}
      onFinish={() => {
        track(EVENTS.REWIND_STORY, { kind: 'year', finished: true });
        if (year < last) navigate(`/rewind/${year + 1}`);
        else onClose();
      }}
    />
  );
};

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
                link: `${window.location.origin}/rewind`,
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
  const close = () => navigate('/');
  const opened = useRef(false);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    const from = new URLSearchParams(window.location.search).get('from');
    track(EVENTS.REWIND_OPENED, { from: ['intro', 'topbar'].includes(from) ? from : 'link' });
  }, []);

  let view;
  if (rest === '' || rest === '/') view = <Home onClose={close} />;
  else if (rest === 'life') view = <LifeStory onClose={() => navigate('/rewind')} />;
  else if (rest === 'prices') view = <PricesStory onClose={() => navigate('/rewind')} />;
  else if (/^\d{4}$/.test(rest))
    view = <YearStory key={rest} year={Number(rest)} onClose={() => navigate('/rewind')} />;
  else view = <Home onClose={close} />;

  return (
    <div className="rewind-layer" role="dialog" aria-modal="true" aria-label="Rewind">
      {view}
    </div>
  );
};

export default RewindPage;
