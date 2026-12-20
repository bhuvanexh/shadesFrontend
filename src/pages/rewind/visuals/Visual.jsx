import { useEffect, useRef } from 'react';
import { Play } from 'lucide-react';
import { easeOut } from '../rewindLogic';
import {
  METRO_COLORS,
  calendarParts,
  eraOf,
  initialsGrid,
  stationLayout,
  tickerText,
  usesPhoto,
} from './visualLogic';
import './visuals.css';

// Rewind visuals (Phase 44, spec §11.5): one animated scene per card, chosen by its template. Every
// scene is CSS motion on transform and opacity (plus one count-up written straight into the DOM),
// staggered with `--d` like the rest of the slide. Reduced motion: the final frame, no movement.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Count a number up into a span (no React state per frame). */
const useCount = (to, from, format, delay = 350) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (reducedMotion()) {
      el.textContent = format(to);
      return undefined;
    }
    let raf = 0;
    let start = 0;
    el.textContent = format(from);
    const tick = (t) => {
      if (!start) start = t + delay;
      const k = t < start ? 0 : easeOut((t - start) / 1400);
      el.textContent = format(from + (to - from) * k);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, from, format, delay]);
  return ref;
};

const Img = ({ src, className, alt = '' }) => (
  <img
    className={className}
    src={src}
    alt={alt}
    loading="eager"
    decoding="async"
    referrerPolicy="no-referrer"
    draggable="false"
  />
);

// ---------- The scenes ----------

const Ticker = ({ p }) => {
  const prefix = p.unit === '₹' ? '₹' : '';
  const suffix = prefix ? '' : p.unit;
  const ref = useCount(p.to, p.from || 0, (v) => tickerText(v, p.to));
  return (
    <div className="rv-ticker">
      {p.label && <p className="rv-ticker-label">{p.label}</p>}
      <p className="rv-ticker-num">
        {prefix && <span className="rv-ticker-pre">{prefix}</span>}
        <span ref={ref}>{tickerText(p.to, p.to)}</span>
      </p>
      {suffix && <p className="rv-ticker-unit">{suffix}</p>}
      <span className="rv-ticker-bar" aria-hidden="true" />
    </div>
  );
};

const Metro = ({ p }) => {
  const color = METRO_COLORS[p.line] || METRO_COLORS.red;
  const stops = stationLayout(p.stations);
  return (
    <div className="rv-metro" style={{ '--line': color }}>
      <p className="rv-metro-name">{p.line} line</p>
      <svg viewBox="0 0 320 120" className="rv-metro-map" aria-hidden="true">
        <line className="rv-metro-track" x1="20" y1="60" x2="300" y2="60" pathLength="1" />
        {stops.map((s, i) => (
          <g key={s.name} className="rv-metro-stop" style={{ '--i': i }}>
            <circle cx={s.x} cy="60" r="7" />
          </g>
        ))}
        <rect className="rv-metro-train" x="8" y="52" width="26" height="16" rx="5" />
      </svg>
      <ol className="rv-metro-labels">
        {stops.map((s, i) => (
          <li
            key={s.name}
            style={{ left: `${(s.x / 320) * 100}%`, '--i': i }}
            className={i % 2 ? 'is-low' : ''}
          >
            {s.name}
          </li>
        ))}
      </ol>
    </div>
  );
};

const Effect = ({ kind }) => {
  if (kind === 'none' || !kind) return null;
  const n = kind === 'confetti' ? 22 : kind === 'rain' ? 26 : 18;
  return (
    <div className={`rv-fx is-${kind}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ '--i': i, '--x': `${(i * 37) % 100}%` }} />
      ))}
    </div>
  );
};

const Scoreboard = ({ p }) => (
  <div className="rv-board">
    <Effect kind={p.effect} />
    <div className="rv-board-panel">
      <p className="rv-board-teams">
        <span>{p.left}</span>
        {p.right && (
          <>
            <em>v</em>
            <span>{p.right}</span>
          </>
        )}
      </p>
      <p className="rv-board-score">{p.score}</p>
    </div>
  </div>
);

const Tv = ({ p, year }) => (
  <div className="rv-tv">
    <span className="rv-tv-ant" aria-hidden="true" />
    <div className="rv-tv-body">
      <div className="rv-tv-screen">
        <span className="rv-tv-static" aria-hidden="true" />
        <div className="rv-tv-on">
          <p className="rv-tv-osd">
            CH {String((p.channel.length * 7) % 90 || 7).padStart(2, '0')} · {p.channel}
          </p>
          <p className="rv-tv-show">{p.show}</p>
          <p className="rv-tv-date">{p.date || year}</p>
        </div>
      </div>
      <span className="rv-tv-knobs" aria-hidden="true" />
    </div>
  </div>
);

const Headline = ({ p }) => (
  <div className="rv-paper">
    <p className="rv-paper-mast">The Shades Gazette</p>
    <p className="rv-paper-date">{p.dateline}</p>
    <p className="rv-paper-head">{p.headline}</p>
    <div className="rv-paper-cols" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  </div>
);

const Poster = ({ p, cover, title }) => (
  <div className="rv-poster">
    <span className="rv-poster-light" aria-hidden="true" />
    <div className="rv-poster-frame">
      {cover ? (
        <Img src={cover} className="rv-poster-img" />
      ) : (
        <p className="rv-poster-type">{title}</p>
      )}
    </div>
    {p.tagline && <p className="rv-poster-tag">{p.tagline}</p>}
  </div>
);

const Record = ({ cover, year, title }) => {
  const era = eraOf(year);
  if (era === 'cassette')
    return (
      <div className="rv-cassette">
        <div className="rv-cassette-label">
          {cover && <Img src={cover} className="rv-cassette-art" />}
          <span>{title}</span>
        </div>
        <div className="rv-cassette-window" aria-hidden="true">
          <span className="rv-reel" />
          <span className="rv-reel" />
        </div>
      </div>
    );
  if (era === 'cd')
    return (
      <div className="rv-cd">
        {cover && <Img src={cover} className="rv-cd-case" />}
        <span className="rv-cd-disc" aria-hidden="true" />
      </div>
    );
  return (
    <div className="rv-phone">
      <div className="rv-phone-screen">
        {cover ? <Img src={cover} className="rv-phone-art" /> : <span className="rv-phone-art" />}
        <p className="rv-phone-title">{title}</p>
        <span className="rv-phone-bar" aria-hidden="true" />
        <span className="rv-eq" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
};

const Book = ({ p, cover, title }) => (
  <div className="rv-book">
    <div className="rv-book-cover">
      {cover ? (
        <Img src={cover} className="rv-book-img" />
      ) : (
        <p className="rv-book-type">{title}</p>
      )}
    </div>
    <div className="rv-book-page">{p.quote ? `“${p.quote}”` : ''}</div>
  </div>
);

const Calendar = ({ p }) => {
  const c = calendarParts(p.date);
  return (
    <div className="rv-cal">
      <div className="rv-cal-pad">
        {[3, 2, 1].map((k) => (
          <span key={k} className="rv-cal-leaf is-gone" style={{ '--i': 3 - k }} aria-hidden="true">
            <b>{c.month}</b>
            <strong>{Math.max(1, c.day - k * 3)}</strong>
          </span>
        ))}
        <span className="rv-cal-leaf">
          <b>{c.month}</b>
          <strong>{c.day}</strong>
          <small>{c.year}</small>
        </span>
      </div>
      {p.label && <p className="rv-cal-label">{p.label}</p>}
    </div>
  );
};

const Launch = ({ p }) =>
  p.effect === 'countdown' ? (
    <div className="rv-launch is-countdown">
      {[3, 2, 1].map((n, i) => (
        <span key={n} className="rv-count" style={{ '--i': i }} aria-hidden="true">
          {n}
        </span>
      ))}
      <span className="rv-rays" aria-hidden="true" />
      <p className="rv-launch-label">{p.label}</p>
    </div>
  ) : (
    <div className="rv-launch is-unbox">
      <span className="rv-rays" aria-hidden="true" />
      <div className="rv-box" aria-hidden="true">
        <span className="rv-flap is-left" />
        <span className="rv-flap is-right" />
      </div>
      <p className="rv-launch-label">{p.label}</p>
    </div>
  );

const Device = ({ p }) => {
  if (p.device === 'nokia')
    return (
      <div className="rv-nokia">
        <div className="rv-nokia-lcd">
          <span className="rv-nokia-bars" aria-hidden="true" />
          <p className="rv-type">{p.text}</p>
        </div>
      </div>
    );
  if (p.device === 'videocall')
    return (
      <div className="rv-call">
        <div className="rv-call-grid" aria-hidden="true">
          {initialsGrid(p.text).map((t, i) => (
            <span key={i} style={{ '--i': i }} className={i === 4 ? 'is-you' : ''}>
              {t}
            </span>
          ))}
        </div>
        <p className="rv-call-caption">{p.text}</p>
      </div>
    );
  if (p.device === 'smartphone')
    return (
      <div className="rv-phone is-note">
        <div className="rv-phone-screen">
          <p className="rv-note">{p.text}</p>
        </div>
      </div>
    );
  return (
    <div className="rv-desk">
      <div className="rv-desk-screen">
        <p className="rv-desk-bar" aria-hidden="true">
          <i />
          <i />
          <i />
        </p>
        <p className="rv-type">{p.text}</p>
      </div>
      <span className="rv-desk-stand" aria-hidden="true" />
    </div>
  );
};

const Remember = ({ date, year }) => (
  <div className="rv-remember">
    <div className="rv-diya" aria-hidden="true">
      <span className="rv-flame" />
      <span className="rv-diya-bowl" />
    </div>
    <p className="rv-remember-date">{date || year}</p>
  </div>
);

const Sticker = ({ p, image }) => (
  <div className="rv-sticker">
    {image &&
      (image.mp4 ? (
        <video
          className="rv-sticker-media"
          src={image.mp4}
          autoPlay={!reducedMotion()}
          muted
          loop
          playsInline
          aria-hidden="true"
        />
      ) : (
        <Img src={image.url} className="rv-sticker-media" />
      ))}
    {p.caption && <p className="rv-sticker-cap">{p.caption}</p>}
  </div>
);

/** A free-licensed photo pinned to the scene like a polaroid. */
const Polaroid = ({ image }) => (
  <figure className="rv-polaroid">
    <Img src={image.url} />
  </figure>
);

/** Who made the image and under what licence (Commons), or GIPHY's mark. */
export const Credit = ({ image }) => {
  if (!image) return null;
  if (image.source === 'giphy')
    return (
      <a className="rv-credit" href={image.pageUrl} target="_blank" rel="noopener noreferrer">
        Powered by GIPHY
      </a>
    );
  return (
    <a className="rv-credit" href={image.pageUrl} target="_blank" rel="noopener noreferrer">
      Photo: {image.author || 'Wikimedia Commons'} · {image.licence}
    </a>
  );
};

/** "Play it" for songs, "Watch the trailer" for films: opens YouTube (the story pauses while away). */
export const YouTubeLink = ({ id, kind }) =>
  id ? (
    <a
      className="rw-btn is-ghost rv-yt"
      href={`https://www.youtube.com/watch?v=${id}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Play size={16} aria-hidden="true" /> {kind === 'film' ? 'Watch the trailer' : 'Play it'}
    </a>
  ) : null;

const SCENES = {
  ticker: Ticker,
  metro: Metro,
  scoreboard: Scoreboard,
  tv: Tv,
  headline: Headline,
  poster: Poster,
  record: Record,
  book: Book,
  calendar: Calendar,
  launch: Launch,
  device: Device,
  remember: Remember,
  sticker: Sticker,
};

/** The scene for a card (null when the card has no visual). */
const Visual = ({ card }) => {
  const v = card.visual;
  const Scene = v && SCENES[v.template];
  if (!Scene) return null;
  const cover = card.item?.catalog?.thumbUrl || null;
  // Image-led scenes use the photo as their picture when there's no catalogue cover.
  const picture = cover || (v.image?.source === 'commons' ? v.image.url : null);
  const pinned = usesPhoto(v.template) && v.image?.source === 'commons';
  return (
    <div className={`rv-scene is-${v.template} rw-in`} style={{ '--d': 1 }} aria-hidden="true">
      <Scene
        p={v.params || {}}
        year={card.year}
        date={card.date}
        cover={picture}
        image={v.image}
        title={card.item?.title || card.title}
      />
      {pinned && <Polaroid image={v.image} />}
    </div>
  );
};

export default Visual;
