import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  DoorOpen,
  Plus,
  Rewind as RewindIcon,
  Share2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { rewindCardImageUrl } from '../../api/rewind';
import { shareLink } from '../../api/share';
import { playTapeSlap, playTick } from '../../audio/player';
import { pushToSavedCrate, readSavedCrate } from '../build/starterCrate';
import { TYPE_LABEL, chartPath, easeOut, hundredThen, rupees, timesMore } from './rewindLogic';
import { useAddToShade, useShareImage } from './useRewindActions';
import copy from './rewindCopy';
import Visual, { Credit, YouTubeLink } from './visuals/Visual';
import { coverFor } from '../../utils/coverSize';

// The slides of a Rewind story (Phase 40). Every element that animates carries `--d` (its place in
// the reveal order); rewind.css turns that into a staggered entrance. Numbers count up by writing
// straight into the DOM (no React state per frame).

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const appOrigin = () => window.location.origin;

/** Count a number up into a span. format(value) → text. */
const useCountUp = (value, { format, duration = 1100, delay = 0, from = 0 }) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || value == null) return undefined;
    if (reducedMotion()) {
      el.textContent = format(value);
      return undefined;
    }
    let raf = 0;
    let start = 0;
    el.textContent = format(from);
    const tick = (t) => {
      if (!start) start = t + delay;
      const k = t < start ? 0 : easeOut((t - start) / duration);
      el.textContent = format(from + (value - from) * k);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, format, duration, delay, from]);
  return ref;
};

const yearText = (v) => String(Math.round(v));

/** Decorative shapes behind a slide, laid out by `variant` (Wrapped's moving geometry). */
const Shapes = ({ variant = 'a' }) => (
  <div className={`rw-shapes is-${variant}`} aria-hidden="true">
    <span className="rw-shape rw-shape-1" />
    <span className="rw-shape rw-shape-2" />
    <span className="rw-shape rw-shape-3" />
  </div>
);

const Words = ({ text, from = 1, className = '' }) => (
  <span className={className}>
    {/* The space goes between the words' boxes: inside an inline-block it would be dropped. */}
    {text.split(' ').map((w, i) => [
      i > 0 && ' ',
      // eslint-disable-next-line react/no-array-index-key
      <span key={i} className="rw-word" style={{ '--d': from + i * 0.6 }}>
        {w}
      </span>,
    ])}
  </span>
);

// ---------- A year ----------

export const YearIntroSlide = ({ year, count, eraProfile }) => {
  const now = new Date().getFullYear();
  const ref = useCountUp(year, { format: yearText, from: now, duration: 1400, delay: 150 });
  return (
    <div className="rw-pane rw-intro">
      <Shapes variant="vhs" />
      <div className="rw-vhs" aria-hidden="true" />
      <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
        <RewindIcon size={16} aria-hidden="true" /> {eraProfile?.badge || copy.yearIntroLead}
      </p>
      <h2 className="rw-mega rw-in" style={{ '--d': 1 }} aria-label={String(year)}>
        <span ref={ref}>{year}</span>
      </h2>
      <p className="rw-sub rw-in" style={{ '--d': 5 }}>
        {eraProfile?.headline || (count > 0 ? copy.yearIntroLine(count) : '')}
      </p>
    </div>
  );
};

const ItemCover = ({ catalog, title }) =>
  catalog?.thumbUrl ? (
    <img
      className="rw-cover rw-in"
      style={{ '--d': 2 }}
      src={coverFor(catalog.thumbUrl, 240)}
      alt=""
      width={180}
      height={180}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      title={title}
    />
  ) : null;

const CRATE_KINDS = new Set(['song', 'album', 'film', 'book']);

const CardActions = ({ card, quiet, onCrateChange }) => {
  const { add, busy: adding } = useAddToShade();
  const { share, busy: sharing } = useShareImage();
  const catalog = card.item?.catalog;
  const canCrate = !quiet && card.item && CRATE_KINDS.has(card.item.kind);
  const [kept, setKept] = useState(() =>
    canCrate
      ? readSavedCrate().some(
          (p) => p.title.toLowerCase() === String(card.item.title || '').toLowerCase(),
        )
      : false,
  );
  const source = card.sources?.[0];

  const keepForRoom = () => {
    if (!card.item) return;
    playTapeSlap();
    const res = pushToSavedCrate({
      id: `rw:${card.id}`,
      kind: card.item.kind,
      title: card.item.title,
      subtitle: [card.item.creator, card.year].filter(Boolean).join(' · '),
      thumbUrl: catalog?.thumbUrl || null,
      provider: catalog?.provider || null,
      providerId: catalog?.providerId || null,
    });
    setKept(res.status !== 'removed');
    onCrateChange?.();
    if (res.status === 'added') toast.success('Kept in your 3D room crate!');
    else if (res.status === 'shade_full') toast('That wall in your starter crate has 5 picks');
  };

  return (
    <div className="rw-actions rw-in" style={{ '--d': 9 }}>
      {canCrate && (
        <button type="button" className={`rw-btn${kept ? ' is-kept' : ''}`} onClick={keepForRoom}>
          {kept ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{' '}
          {kept ? copy.keptInCrate : copy.keepInCrate}
        </button>
      )}
      {catalog && (
        <button
          type="button"
          className="rw-btn is-ghost"
          disabled={adding}
          onClick={() => add(catalog)}
        >
          <Plus size={15} aria-hidden="true" /> {copy.addToShade}
        </button>
      )}
      {!quiet && <YouTubeLink id={card.visual?.youtubeId} kind={card.item?.kind || card.type} />}
      {/* No share card for losses and tragedies: they're part of the story, not something to post. */}
      {!quiet && (
        <button
          type="button"
          className="rw-btn is-ghost"
          disabled={sharing}
          onClick={() =>
            share({
              url: rewindCardImageUrl(card.id),
              filename: `shades-rewind-${card.id}.png`,
              text: `${card.year}: ${card.title}`,
              link: `${appOrigin()}/rewind/${card.year}`,
              card: 'rewind',
            })
          }
        >
          <Share2 size={16} aria-hidden="true" /> {copy.share}
        </button>
      )}
      {source && (
        <a className="rw-source" href={source.url} target="_blank" rel="noopener noreferrer">
          {copy.source}: {source.title || new URL(source.url).hostname}
        </a>
      )}
      {!quiet && <Credit image={card.visual?.image} />}
    </div>
  );
};

/** One card of the year. Layout varies by type: covers float for films and music, losses go quiet. */
export const CardSlide = ({ card, index, onCrateChange }) => {
  const variant = ['a', 'b', 'c'][index % 3];
  const quiet = card.type === 'loss' || card.type === 'tragedy';
  const item = card.item;
  return (
    <div className={`rw-pane rw-card is-${card.type} ${quiet ? 'is-quiet' : ''}`}>
      {!quiet && <Shapes variant={variant} />}
      <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
        <span className="rw-year-chip">{card.year}</span> {TYPE_LABEL[card.type] || card.type}
      </p>
      {/* Phase 44: the card's animated scene; cards without one keep the floating cover. */}
      {card.visual ? (
        <Visual card={card} />
      ) : (
        <ItemCover catalog={item?.catalog} title={item?.title} />
      )}
      <h2 className="rw-title">
        <Words text={card.title} from={2} />
      </h2>
      {item?.creator && (
        <p className="rw-creator rw-in" style={{ '--d': 5 }}>
          {item.creator}
          {item.film ? ` · ${item.film}` : ''}
        </p>
      )}
      <p className="rw-line rw-in" style={{ '--d': 6 }}>
        {card.line}
      </p>
      {card.detail && (
        <p className="rw-detail rw-in" style={{ '--d': 7 }}>
          {card.detail}
        </p>
      )}
      <CardActions card={card} quiet={quiet} onCrateChange={onCrateChange} />
    </div>
  );
};

const PRICE_ORDER = ['petrol_delhi', 'momos_plate', 'maggi_pack', 'usd_inr', 'gold_10g'];
const DECIMALS = { petrol_delhi: 2, momos_plate: 0, maggi_pack: 0, usd_inr: 2, gold_10g: 0 };

/** Phase 53: Solo 50/50 "This or That" split duel slide (zero crowd vote numbers needed). */
export const EraDuelSlide = ({ year, duel, picked, onPick }) => (
  <div className="rw-pane rw-duel">
    <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
      <span className="rw-year-chip">{year}</span> {duel.kicker}
    </p>
    <h2 className="rw-title rw-in" style={{ '--d': 1 }}>
      {duel.prompt}
    </h2>
    <div className="rw-duel-grid rw-in" style={{ '--d': 3 }}>
      {[duel.a, duel.b].map((opt, idx) => {
        const active = picked?.id === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            className={`rw-duel-card is-side-${idx}${active ? ' is-picked' : ''}`}
            onClick={() => {
              playTapeSlap();
              onPick(opt);
            }}
          >
            <span className="rw-duel-tag">{idx === 0 ? 'SIDE A' : 'SIDE B'}</span>
            <strong>{opt.title}</strong>
            <small>{opt.sub}</small>
            {active && <em className="rw-duel-stamp">STAMPED ON RECEIPT ✓</em>}
          </button>
        );
      })}
    </div>
    <p className="rw-footnote rw-in" style={{ '--d': 5 }}>
      {picked
        ? 'Tap right edge to keep rolling →'
        : 'Tap your side (stamps your personal era receipt)'}
    </p>
  </div>
);

/** Phase 53: Solo "Guess Before Reveal" memory cliffhanger slide. */
export const EraGuessSlide = ({ year, guess, picked, onPick }) => (
  <div className="rw-pane rw-guess">
    <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
      <span className="rw-year-chip">{year}</span> {guess.kicker}
    </p>
    <h2 className="rw-title rw-in" style={{ '--d': 1 }}>
      {guess.question}
    </h2>
    <div className="rw-guess-opts rw-in" style={{ '--d': 3 }}>
      {guess.options.map((opt) => {
        const chosen = picked?.value === opt.value;
        const revealed = Boolean(picked);
        return (
          <button
            key={opt.label}
            type="button"
            disabled={revealed}
            className={`rw-guess-btn${chosen ? ' is-chosen' : ''}${revealed && opt.correct ? ' is-correct' : ''}${revealed && chosen && !opt.correct ? ' is-wrong' : ''}`}
            onClick={() => {
              playTick();
              onPick(opt);
            }}
          >
            <span>{opt.label}</span>
            {revealed && opt.correct && <b>✓</b>}
          </button>
        );
      })}
    </div>
    {picked && (
      <div className="rw-guess-reveal">
        <p className="rw-mega is-price">{guess.answer}</p>
        <p className="rw-line">
          {picked.correct ? 'Spot on. ' : 'Wild, right? '}
          {guess.punchline}
        </p>
      </div>
    )}
  </div>
);

const PriceRow = ({ id, value, d }) => {
  const decimals = DECIMALS[id];
  const ref = useCountUp(value, { format: (v) => rupees(v, decimals), delay: d * 120 });
  return (
    <div className="rw-price rw-in" style={{ '--d': d }}>
      <span className="rw-price-label">{copy.priceLabels[id]}</span>
      <span className="rw-price-value" ref={ref}>
        {rupees(value, decimals)}
      </span>
    </div>
  );
};

/** What things cost that year (only the series that have an approved value). */
export const YearPricesSlide = ({ year, prices }) => (
  <div className="rw-pane rw-prices">
    <Shapes variant="c" />
    <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
      <span className="rw-year-chip">{year}</span> {copy.yearPrices}
    </p>
    <div className="rw-price-list">
      {PRICE_ORDER.filter((id) => prices[id]).map((id, i) => (
        <PriceRow key={id} id={id} value={prices[id].value} d={1 + i * 2} />
      ))}
    </div>
  </div>
);

export const YearOutroSlide = ({
  year,
  eraProfile,
  prevYear,
  nextYear,
  duelChoice,
  guessPick,
  crateCount = 0,
  onYear,
  onOpenRoom,
  onClose,
  onReplay,
}) => (
  <div className="rw-pane rw-outro">
    <Shapes variant="b" />
    <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
      YOUR {year} ERA RECEIPT
    </p>
    <h2 className="rw-mega rw-in" style={{ '--d': 1 }}>
      {year}
    </h2>
    <div className="rw-receipt rw-in" style={{ '--d': 2 }}>
      <p className="rw-receipt-head">{eraProfile?.badge || `REWIND ${year}`}</p>
      {duelChoice && (
        <p>
          <span>Your allegiance:</span> <strong>{duelChoice.title}</strong>
        </p>
      )}
      {guessPick && (
        <p>
          <span>Street memory check:</span>{' '}
          <strong>
            {guessPick.correct ? 'Nailed it first try' : `Guessed ${guessPick.label}`}
          </strong>
        </p>
      )}
      <p>
        <span>Room crate:</span>{' '}
        <strong>
          {crateCount > 0
            ? `${crateCount} ${crateCount === 1 ? 'classic' : 'classics'} ready for your wall`
            : 'Tap + Keep on any song or film to stock your 3D room'}
        </strong>
      </p>
    </div>
    <div className="rw-outro-actions rw-in" style={{ '--d': 3 }}>
      {onOpenRoom && (
        <button type="button" className="rw-btn" onClick={onOpenRoom}>
          <DoorOpen size={16} aria-hidden="true" />{' '}
          {crateCount > 0
            ? `Drop ${crateCount} kept ${crateCount === 1 ? 'pick' : 'picks'} into my 3D Room`
            : 'Build my 3D Room in 15s'}
        </button>
      )}
      {nextYear && (
        <button type="button" className="rw-btn is-ghost" onClick={() => onYear(nextYear)}>
          Play {nextYear} tape <ArrowRight size={16} aria-hidden="true" />
        </button>
      )}
      {prevYear && (
        <button type="button" className="rw-btn is-ghost" onClick={() => onYear(prevYear)}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to {prevYear} tape
        </button>
      )}
      <button type="button" className="rw-link" onClick={onReplay}>
        {copy.replay}
      </button>
      <button type="button" className="rw-link" onClick={onClose}>
        {copy.backToGlobe}
      </button>
    </div>
  </div>
);

// ---------- A life ----------

export const LifeIntroSlide = ({ born }) => (
  <div className="rw-pane rw-intro">
    <Shapes variant="vhs" />
    <div className="rw-vhs" aria-hidden="true" />
    <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
      <RewindIcon size={16} aria-hidden="true" /> {copy.lifeIntroLead(born)}
    </p>
    <h2 className="rw-title is-big">
      <Words text={copy.lifeIntroLine} from={1} />
    </h2>
  </div>
);

export const LifeStopSlide = ({ stop, index }) => {
  const ref = useCountUp(stop.year, { format: yearText, from: stop.year + 6, duration: 700 });
  const petrol = stop.prices?.petrol_delhi?.value;
  return (
    <div className="rw-pane rw-life-stop">
      <Shapes variant={['a', 'b', 'c'][index % 3]} />
      <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
        {copy.lifeStop(stop)}
      </p>
      <h2 className="rw-mega rw-in" style={{ '--d': 1 }} aria-label={String(stop.year)}>
        <span ref={ref}>{stop.year}</span>
      </h2>
      {stop.cards.length ? (
        <ul className="rw-life-list">
          {stop.cards.map((c, i) => (
            <li key={c.id} className="rw-life-item rw-in" style={{ '--d': 3 + i }}>
              {c.item?.catalog?.thumbUrl ? (
                <img
                  src={coverFor(c.item.catalog.thumbUrl, 120)}
                  alt=""
                  width={48}
                  height={48}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="rw-life-dot" aria-hidden="true" />
              )}
              <span>
                <span className="rw-life-type">{TYPE_LABEL[c.type]}</span>
                <span className="rw-life-title">{c.title}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rw-sub rw-in" style={{ '--d': 3 }}>
          {copy.lifeNothing}
        </p>
      )}
      {petrol && (
        <p className="rw-footnote rw-in" style={{ '--d': 7 }}>
          {copy.priceLabels.petrol_delhi}: {rupees(petrol)}
        </p>
      )}
    </div>
  );
};

export const LifeOutroSlide = ({ onShare, sharing, onAnyYear, onClose }) => (
  <div className="rw-pane rw-outro">
    <Shapes variant="b" />
    <h2 className="rw-title is-big">
      <Words text={copy.lifeOutroLead} from={0} />
    </h2>
    <div className="rw-outro-actions rw-in" style={{ '--d': 3 }}>
      <button type="button" className="rw-btn" disabled={sharing} onClick={onShare}>
        <Share2 size={16} aria-hidden="true" /> {copy.lifeShare}
      </button>
      <button type="button" className="rw-btn is-ghost" onClick={onAnyYear}>
        {copy.anyYear}
      </button>
      <button type="button" className="rw-link" onClick={onClose}>
        {copy.backToGlobe}
      </button>
    </div>
  </div>
);

// ---------- Prices ----------

export const PricesIntroSlide = () => (
  <div className="rw-pane rw-intro">
    <Shapes variant="vhs" />
    <div className="rw-vhs" aria-hidden="true" />
    <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
      <RewindIcon size={16} aria-hidden="true" /> {copy.pricesIntroLead}
    </p>
    <h2 className="rw-title is-big">
      <Words text={copy.pricesIntroLine} from={1} />
    </h2>
  </div>
);

const W = 320;
const H = 180;

export const SeriesSlide = ({ series }) => {
  const pts = series.points;
  const firstPt = pts[0];
  const lastPt = pts[pts.length - 1];
  const { d, dots } = chartPath(pts, { width: W, height: H, pad: 10 });
  const ref = useCountUp(lastPt?.value, {
    format: (v) => rupees(v, series.decimals),
    from: firstPt?.value || 0,
    duration: 1600,
    delay: 500,
  });
  const x = timesMore(firstPt?.value, lastPt?.value);
  return (
    <div className="rw-pane rw-series">
      <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
        {series.label}
      </p>
      <p className="rw-price-then rw-in" style={{ '--d': 1 }}>
        {rupees(firstPt?.value, series.decimals)} <span>{copy.pricesThen(firstPt?.year)}</span>
      </p>
      <svg
        className="rw-chart rw-in"
        style={{ '--d': 2 }}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={series.label}
      >
        <path className="rw-chart-line" d={d} pathLength="1" />
        {dots.length > 0 && (
          <circle
            className="rw-chart-end"
            cx={dots[dots.length - 1].x}
            cy={dots[dots.length - 1].y}
            r="5"
          />
        )}
      </svg>
      <p className="rw-mega is-price rw-in" style={{ '--d': 4 }}>
        <span ref={ref}>{rupees(lastPt?.value, series.decimals)}</span>
      </p>
      <p className="rw-sub rw-in" style={{ '--d': 5 }}>
        {copy.pricesNow(lastPt?.year)}
        {x ? ` · ${copy.timesMore(x)}` : ''}
      </p>
      <p className="rw-footnote rw-in" style={{ '--d': 6 }}>
        {series.unit}
      </p>
    </div>
  );
};

export const HundredSlide = ({ points, year, nowYear }) => {
  const v = hundredThen(points, year, nowYear);
  const ref = useCountUp(v, { format: (n) => rupees(n, 0), from: 100, duration: 1500, delay: 400 });
  const sharePrices = async () => {
    const formatted = rupees(v, 0);
    const url = `${appOrigin()}/rewind/prices`;
    const how = await shareLink({
      title: 'Delhi Street Inflation — Shades Rewind',
      text: `₹100 in ${year} feels like ${formatted} today in Delhi.`,
      url,
    });
    if (how === 'copied') toast.success('Street-inflation link copied!');
  };
  return (
    <div className="rw-pane rw-hundred">
      <Shapes variant="a" />
      <p className="rw-kicker rw-in" style={{ '--d': 0 }}>
        {copy.hundredLead(year)}
      </p>
      <p className="rw-mega is-price rw-in" style={{ '--d': 1 }}>
        <span ref={ref}>{rupees(v, 0)}</span>
      </p>
      <p className="rw-sub rw-in" style={{ '--d': 3 }}>
        {copy.hundredLine(rupees(v, 0))}
      </p>
      <div className="rw-actions rw-in" style={{ '--d': 4 }}>
        <button type="button" className="rw-btn" onClick={sharePrices}>
          <Share2 size={16} aria-hidden="true" /> Share street inflation
        </button>
      </div>
      <p className="rw-footnote rw-in" style={{ '--d': 5 }}>
        {copy.pricesSource}
      </p>
    </div>
  );
};
