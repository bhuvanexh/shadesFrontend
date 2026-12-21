import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Hand,
  Share2,
  Sparkles,
  Moon,
  PenLine,
  Plus,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { useUserPlans } from '../../../api/groups';
import useTimeTheme from '../../../theme/useTimeTheme';
import Avatar from '../../../components/data-display/Avatar';
import ItemPopover from '../../../components/shades/ItemPopover';
import {
  RING,
  ROOM,
  SECTION_SPOT,
  SPOTS,
  behind,
  cameraFor,
  cameraTransform,
  nearestYaw,
  ringOf,
  spineCount,
  spines,
  stock,
  swipeDir,
  ticketDate,
  turn,
} from './roomModel';
import './room3d.css';

// The room (Phase 48, spec §8): a person's whole profile as a small 3D room. CSS planes only (no 3D
// engine): four walls, floor and ceiling, furniture as flat boxes. One transform on the world is
// the camera. Swipe (or drag, or the arrows) to turn around; tap a thing to walk up to it; plans,
// people and settings open on their objects (the corkboard, the phone, the door).

const SWIPED_KEY = 'shades_room_swiped_v1';
const readSwiped = () => {
  try {
    return localStorage.getItem(SWIPED_KEY) === '1';
  } catch {
    return false;
  }
};
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const WALL_FRAME = {
  n: `translate3d(${-ROOM.W / 2}px, ${-ROOM.H / 2}px, ${-ROOM.D / 2}px)`,
  e: `translate3d(${ROOM.W / 2}px, ${-ROOM.H / 2}px, ${-ROOM.D / 2}px) rotateY(-90deg)`,
  s: `translate3d(${ROOM.W / 2}px, ${-ROOM.H / 2}px, ${ROOM.D / 2}px) rotateY(180deg)`,
  w: `translate3d(${-ROOM.W / 2}px, ${-ROOM.H / 2}px, ${ROOM.D / 2}px) rotateY(90deg)`,
};

/** A flat thing in a wall's own space: left/top/width/height in wall px, plus a 3D transform. */
const at = (u, v, w, h, transform) => ({
  left: u,
  top: v,
  width: w,
  height: h,
  transform,
});
/** A plane parallel to the wall, `depth` px into the room. */
const out = (u, v, w, h, depth) => at(u, v, w, h, `translateZ(${depth}px)`);
/** A horizontal plane (a shelf, a desk top) at height v, reaching `depth` px into the room. */
const flat = (u, v, w, depth, lift = 0) =>
  at(u, v, w, depth, `translateZ(${lift}px) rotateX(90deg)`);
/** A side panel at u, reaching `depth` px into the room. */
const side = (u, v, depth, h) => at(u, v, depth, h, 'rotateY(-90deg)');

const Cover = ({ thing, className = '', style, onTap, tabbable, label }) => (
  <button
    type="button"
    className={`r3-cover ${className}`}
    style={style}
    tabIndex={tabbable ? 0 : -1}
    aria-label={label || `${thing.title}${thing.subtitle ? `, ${thing.subtitle}` : ''}`}
    onClick={(e) => onTap(e.currentTarget, thing)}
  >
    {thing.thumbUrl ? (
      <img src={thing.thumbUrl} alt="" decoding="async" referrerPolicy="no-referrer" />
    ) : (
      <span className="r3-noart">{thing.title}</span>
    )}
  </button>
);

/** One shelf row: real books face out, decorative spines fill the rest. */
const ShelfRow = ({ books, row, top, onTap, tabbable, addLink }) => {
  const fill = spines(spineCount(788 - books.length * 140 - (addLink ? 140 : 0)), row);
  return (
    <div className="r3-shelf-row" style={{ top }}>
      {books.map((b) => (
        <Cover key={b.key} thing={b} className="is-book" onTap={onTap} tabbable={tabbable} />
      ))}
      {addLink}
      <span className="r3-spines" aria-hidden="true">
        {fill.map((s, i) => (
          <i
            key={i}
            style={{
              width: s.width,
              height: s.height,
              background: s.colour,
              transform: s.lean ? `rotate(${s.lean}deg)` : undefined,
            }}
          />
        ))}
      </span>
    </div>
  );
};

const Room3D = ({
  profile,
  editable = false,
  section = '',
  onLeave,
  onClose,
  onSection,
  panel,
  about,
  aboutLabel,
}) => {
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const { data: plans } = useUserPlans(profile.username, { enabled: signedIn });
  const { theme, setMode } = useTimeTheme();
  const room = useMemo(() => stock(profile, plans), [profile, plans]);

  const viewRef = useRef(null);
  const worldRef = useRef(null);
  const [size, setSize] = useState(null); // the view's { w, h }
  const [spot, setSpot] = useState(() => SECTION_SPOT[section] || 'room');
  const [yaw, setYaw] = useState(0);
  const [lamp, setLamp] = useState(true);
  const [open, setOpen] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [swiped, setSwiped] = useState(readSwiped);
  const lastTrigger = useRef(null);
  const finePointer = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches,
    [],
  );
  const drag = useRef(null);
  const suppressClick = useRef(false);

  // The room covers the map: tell the map's own animations to rest while it's open.
  useEffect(() => {
    document.documentElement.setAttribute('data-map-covered', '');
    return () => document.documentElement.removeAttribute('data-map-covered');
  }, []);

  // A section in the URL walks to its object.
  useEffect(() => {
    if (SECTION_SPOT[section]) setSpot(SECTION_SPOT[section]);
  }, [section]);

  // The free area between the top bar and the bottom controls.
  useLayoutEffect(() => {
    const el = viewRef.current;
    if (!el) return undefined;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The free area between the top bar and the bottom controls (or the open sheet on a phone).
  const view = useMemo(() => {
    if (!size) return null;
    const phone = size.w < 720;
    const top = phone ? 64 : 76;
    const bottom = phone ? (section ? Math.round(size.h * 0.6) : 118) : 96;
    return { w: size.w, h: Math.max(160, size.h - top - bottom), top };
  }, [size, section]);

  const cam = useMemo(() => {
    if (!view) return null;
    const c = cameraFor(spot, view);
    return { ...c, yaw: nearestYaw(yaw, c.yaw) };
  }, [spot, view, yaw]);
  // Keep the unwrapped yaw so the next turn takes the short way round.
  useEffect(() => {
    if (cam && cam.yaw !== yaw) setYaw(cam.yaw);
  }, [cam, yaw]);

  // The camera is written straight to the DOM (a finger drag writes it too, without React).
  useLayoutEffect(() => {
    if (cam && worldRef.current) worldRef.current.style.transform = cameraTransform(cam);
  }, [cam]);

  const walkTo = useCallback(
    (id) => {
      setOpen(null);
      setAboutOpen(false);
      if (section && SECTION_SPOT[section] !== id) onSection?.('');
      setSpot(id);
    },
    [section, onSection],
  );
  const markSwiped = () => {
    if (swiped) return;
    setSwiped(true);
    try {
      localStorage.setItem(SWIPED_KEY, '1');
    } catch {
      /* private mode: the hint just shows again next time */
    }
  };
  const turnBy = useCallback(
    (dir) => {
      markSwiped();
      walkTo(turn(spot, dir));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- markSwiped only reads `swiped`
    [spot, walkTo, swiped],
  );
  const back = useCallback(() => {
    if (open) return setOpen(null);
    if (section) return onSection?.('');
    if (!RING.includes(spot)) return setSpot(ringOf(spot));
    return undefined;
  }, [open, section, spot, onSection]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]'))
        return;
      if (e.key === 'Escape' && !open && (section || !RING.includes(spot))) {
        e.preventDefault();
        back();
      } else if (!section && !open && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        turnBy(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, section, spot, back, turnBy]);

  // Swipe / drag to turn around. The world follows the finger a little, then snaps.
  const onPointerDown = (e) => {
    if (section || e.button > 0) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      moving: false,
      id: e.pointerId,
    };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !cam) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moving) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      d.moving = true;
      viewRef.current?.setPointerCapture?.(e.pointerId);
      viewRef.current?.classList.add('is-dragging');
    }
    if (!reducedMotion() && worldRef.current)
      worldRef.current.style.transform = cameraTransform(
        cam,
        Math.max(-40, Math.min(40, -dx * 0.16)),
      );
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moving) return;
    viewRef.current?.classList.remove('is-dragging');
    suppressClick.current = true;
    setTimeout(() => {
      suppressClick.current = false;
    }, 0);
    const dir = swipeDir(e.clientX - d.x, e.clientY - d.y, performance.now() - d.t);
    if (dir) turnBy(dir);
    else if (worldRef.current && cam) worldRef.current.style.transform = cameraTransform(cam);
  };

  const here = SPOTS[spot];
  const facing = here.wall;
  const tabbableOn = (wallOrSpot) =>
    !section && (SPOTS[wallOrSpot] ? spot === wallOrSpot : facing === wallOrSpot);

  /** Tap a thing: walk up first if it belongs to a closer spot, else act. */
  const reach = (target, act) => (e) => {
    if (suppressClick.current) return;
    const spots = [].concat(target);
    const close = spots.some((t) => spot === t || (RING.includes(t) && ringOf(spot) === t));
    if (!close) {
      e?.preventDefault?.();
      walkTo(spots[0]);
      return;
    }
    act?.(e);
  };
  const tapCover = (targetSpot) => (button, thing) =>
    reach(targetSpot, () => {
      lastTrigger.current = button;
      setOpen((cur) =>
        cur?.item === thing.item
          ? null
          : { item: thing.item, shade: thing.shade, anchor: button.getBoundingClientRect() },
      );
    })();

  const addLink = (shade, label, className) =>
    editable ? (
      <Link
        to={`/shades/${shade}/edit`}
        className={`r3-add ${className}`}
        tabIndex={
          tabbableOn(shade === 'books' ? 'shelf' : shade === 'film' ? 'posters' : 'music') ? 0 : -1
        }
      >
        <Plus size={18} aria-hidden="true" />
        <span>{label}</span>
      </Link>
    ) : null;

  // Books: 3 shelves of up to 5.
  const rows = [0, 1, 2].map((r) => room.books.slice(r * 5, r * 5 + 5));
  const night = theme !== 'day';
  const words = {
    shelf: room.empty.books
      ? editable
        ? 'Your shelf is waiting for books.'
        : 'No books on this shelf yet.'
      : room.more.books
        ? `+${room.more.books} more books`
        : 'Tap a book to open it.',
    posters: room.empty.film
      ? editable
        ? 'Put up your first poster.'
        : 'No posters up yet.'
      : room.more.film
        ? `+${room.more.film} more films`
        : 'Tap a poster to open it.',
    music: room.empty.music
      ? editable
        ? 'Nothing on the turntable yet.'
        : 'No records yet.'
      : room.more.music
        ? `+${room.more.music} more records`
        : 'Tap a record to open it.',
  };
  const hint = {
    room: 'Tap the desk or the corkboard',
    posters: words.posters,
    corner: editable ? 'The records, or the door to Settings' : 'The records, or the door out',
    shelf: words.shelf,
    desk: editable
      ? 'The monitor shows your next plan; the phone, your people'
      : 'The monitor shows their next plan',
    board: 'Tap a ticket to see the plans',
    music: words.music,
    door: editable ? 'Open it for Settings' : 'The way out',
  }[spot];
  const editShade = { shelf: 'books', posters: 'film', music: 'music' }[spot];

  return (
    <section
      className="r3"
      data-lit={night ? 'night' : 'day'}
      data-lamp={lamp ? 'on' : 'off'}
      data-spot={spot}
      data-facing={facing}
      data-behind={behind(facing)}
      data-section={section || undefined}
      aria-label={`@${profile.username}’s room`}
    >
      <div
        className="r3-view"
        ref={viewRef}
        style={
          view
            ? {
                perspective: `${cam?.P || 800}px`,
                perspectiveOrigin: `50% ${view.top + view.h / 2}px`,
              }
            : undefined
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <div
          className="r3-world"
          ref={worldRef}
          style={view ? { top: view.top + view.h / 2 } : undefined}
        >
          {/* Floor and ceiling */}
          <div
            className="r3-floor"
            style={{
              width: ROOM.W,
              height: ROOM.D,
              transform: `translate3d(${-ROOM.W / 2}px, ${ROOM.H / 2}px, ${-ROOM.D / 2}px) rotateX(90deg)`,
            }}
          >
            <span className="r3-rug" />
            <span className="r3-floor-light" />
          </div>
          <div
            className="r3-ceiling"
            style={{
              width: ROOM.W,
              height: ROOM.D,
              transform: `translate3d(${-ROOM.W / 2}px, ${-ROOM.H / 2}px, ${ROOM.D / 2}px) rotateX(-90deg)`,
            }}
          />

          {/* North: window, desk, corkboard */}
          <div className="r3-wall is-n" style={{ transform: WALL_FRAME.n }}>
            <div className="r3-skin" style={{ width: ROOM.W, height: ROOM.H }}>
              <span className="r3-lights" aria-hidden="true">
                {Array.from({ length: 11 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left: `${4 + i * 9.2}%`,
                      top: `${Math.sin((i / 10) * Math.PI) * 26 + 6}px`,
                    }}
                  />
                ))}
              </span>
              <div className="r3-window" style={at(255, 140, 380, 400)} aria-hidden="true">
                <span className="r3-sky" />
                <span className="r3-moon" />
                <span className="r3-stars">
                  {Array.from({ length: 14 }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        left: `${(i * 37) % 96}%`,
                        top: `${(i * 23) % 52}%`,
                        animationDelay: `${(i % 5) * 0.7}s`,
                      }}
                    />
                  ))}
                </span>
                <svg className="r3-skyline" viewBox="0 0 380 120" preserveAspectRatio="none">
                  <path d="M0 120V78h22V60h18v18h16V44h14V30h6v14h12v34h20V64l14-10 14 10v14h18V52h10V36l6-8 6 8v16h10v26h24V58h16v-8h10v8h12v20h22V70h20V48h16v30h22V62h14v58Z" />
                  <g className="r3-windows">
                    {[30, 76, 132, 196, 250, 312, 350].map((x, i) => (
                      <rect key={x} x={x} y={84 + (i % 3) * 9} width="4" height="5" />
                    ))}
                  </g>
                </svg>
                <span className="r3-pane" />
              </div>
              <button
                type="button"
                className="r3-board"
                style={at(655, 180, 230, 300)}
                tabIndex={tabbableOn('n') ? 0 : -1}
                aria-label="The corkboard: plans"
                onClick={reach(['board', 'desk'], () => onSection?.('plans'))}
              >
                {room.plans.tickets.length ? (
                  room.plans.tickets.map((ev, i) => (
                    <span key={ev._id || i} className={`r3-ticket t${i}`}>
                      <b>{ticketDate(ev.startsAt)}</b>
                      <span>{ev.title}</span>
                    </span>
                  ))
                ) : (
                  <span className="r3-board-note">
                    {room.plans.hidden
                      ? 'Plans kept private'
                      : editable
                        ? 'No plans pinned yet'
                        : 'No plans yet'}
                  </span>
                )}
                <span className="r3-pin p1" />
                <span className="r3-pin p2" />
              </button>
              <span className="r3-glow" aria-hidden="true" />
              <span className="r3-shadow-corners" aria-hidden="true" />
            </div>
            {/* Plant, standing on the floor in the corner */}
            <div className="r3-plant" style={out(28, 700, 170, 300, 110)} aria-hidden="true">
              <svg viewBox="0 0 170 300">
                <path className="leaf" d="M85 170C60 120 30 110 18 70c35 8 60 40 67 100Z" />
                <path className="leaf" d="M85 170c10-60 40-90 70-110-2 45-30 85-70 110Z" />
                <path className="leaf" d="M85 175C80 110 90 60 110 20c10 50 0 110-25 155Z" />
                <path className="leaf dark" d="M85 180c-30-30-62-30-80-20 25 20 55 25 80 20Z" />
                <path className="pot" d="M45 190h80l-10 100H55Z" />
              </svg>
            </div>
            {/* The desk */}
            <div className="r3-desk-top" style={flat(140, 700, 620, 260)}>
              <span className="r3-lamp-pool" />
            </div>
            <div className="r3-desk-front" style={out(140, 700, 620, 34, 260)} />
            <div className="r3-leg" style={out(156, 734, 16, 266, 244)} />
            <div className="r3-leg" style={out(728, 734, 16, 266, 244)} />
            <div className="r3-leg is-back" style={out(156, 734, 16, 266, 30)} />
            <div className="r3-leg is-back" style={out(728, 734, 16, 266, 30)} />
            <button
              type="button"
              className="r3-monitor"
              style={out(300, 470, 300, 196, 70)}
              tabIndex={tabbableOn('n') ? 0 : -1}
              aria-label={room.plans.next ? `Up next: ${room.plans.next.title}` : 'Plans'}
              onClick={reach(['desk', 'phone', 'board'], () => onSection?.('plans'))}
            >
              <span className="r3-screen">
                <small>{room.plans.next ? 'up next' : 'plans'}</small>
                <strong>
                  {room.plans.next
                    ? room.plans.next.title
                    : room.plans.hidden
                      ? 'Kept private'
                      : !signedIn
                        ? 'Sign in to see plans'
                        : editable
                          ? 'Nothing planned yet'
                          : 'No plans yet'}
                </strong>
                {room.plans.next && <em>{ticketDate(room.plans.next.startsAt)}</em>}
              </span>
            </button>
            <div className="r3-stand" style={out(432, 666, 36, 34, 74)} aria-hidden="true" />
            <button
              type="button"
              className="r3-lamp"
              style={out(170, 520, 110, 180, 80)}
              tabIndex={tabbableOn('n') ? 0 : -1}
              aria-label={lamp ? 'Switch the lamp off' : 'Switch the lamp on'}
              aria-pressed={lamp}
              onClick={(e) => {
                if (suppressClick.current) return;
                e.stopPropagation();
                setLamp((v) => !v);
              }}
            >
              <svg viewBox="0 0 110 180" aria-hidden="true">
                <path className="arm" d="M30 176h50M55 176V120L30 70l40-30" />
                <path className="shade" d="M52 22l40 8-14 38-40-6Z" />
                <circle className="bulb" cx="62" cy="62" r="9" />
              </svg>
            </button>
            {editable ? (
              <button
                type="button"
                className="r3-phone"
                style={out(636, 618, 52, 82, 150)}
                tabIndex={tabbableOn('n') ? 0 : -1}
                aria-label="Your phone: people, fist bumps and connections"
                onClick={reach(['desk', 'phone'], () => onSection?.('people'))}
              >
                <Smartphone aria-hidden="true" />
              </button>
            ) : (
              <span
                className="r3-phone is-decor"
                style={out(636, 618, 52, 82, 150)}
                aria-hidden="true"
              />
            )}
            <span className="r3-mug" style={out(706, 650, 40, 50, 190)} aria-hidden="true">
              <i className="steam" />
              <i className="steam" />
            </span>
          </div>

          {/* East: the poster wall, and the bed */}
          <div className="r3-wall is-e" style={{ transform: WALL_FRAME.e }}>
            <div className="r3-skin" style={{ width: ROOM.D, height: ROOM.H }}>
              <div className="r3-posters">
                {room.films.map((f, i) => (
                  <Cover
                    key={f.key}
                    thing={f}
                    className={`is-poster p${i}`}
                    onTap={tapCover('posters')}
                    tabbable={tabbableOn('posters')}
                  />
                ))}
                {room.empty.film && (
                  <span className="r3-print" aria-hidden="true">
                    <svg viewBox="0 0 100 150">
                      <circle cx="50" cy="58" r="30" />
                      <path d="M0 150V110c30-20 70-20 100 0v40Z" />
                    </svg>
                  </span>
                )}
                {addLink('film', room.empty.film ? 'Add films' : 'Add', 'is-poster')}
              </div>
              {room.directors.length > 0 && (
                <span className="r3-plaque is-film">
                  {room.directors.map((n) => n.title).join(' · ')}
                </span>
              )}
              <span className="r3-shadow-corners" aria-hidden="true" />
            </div>
            <div className="r3-bed-top" data-hide="n s w" style={flat(0, 760, 520, 400)}>
              <span className="r3-pillow" />
              <span className="r3-blanket" />
            </div>
            <div className="r3-bed-front" data-hide="n s w" style={out(0, 760, 520, 240, 400)} />
            <div className="r3-bed-end" data-hide="n s w" style={side(520, 760, 400, 240)} />
          </div>

          {/* South: the music corner and the door */}
          <div className="r3-wall is-s" style={{ transform: WALL_FRAME.s }}>
            <div className="r3-skin" style={{ width: ROOM.W, height: ROOM.H }}>
              <span className="r3-plank" style={at(30, 470, 530, 16)} />
              <div className="r3-records" style={at(44, 330, 510, 140)}>
                {room.records.map((r) => (
                  <Cover
                    key={r.key}
                    thing={r}
                    className="is-record"
                    onTap={tapCover('music')}
                    tabbable={tabbableOn('music')}
                  />
                ))}
                {room.empty.music && addLink('music', 'Add music', 'is-record')}
              </div>
              {room.artists.length > 0 && (
                <span className="r3-plaque is-music" style={at(130, 270, 340, 34)}>
                  {room.artists.map((n) => n.title).join(' · ')}
                </span>
              )}
              <span className="r3-doorway" style={at(590, 190, 250, 810)} />
              <span className="r3-shadow-corners" aria-hidden="true" />
            </div>
            {/* The cabinet with the turntable */}
            <div className="r3-cabinet-top" style={flat(40, 700, 440, 230)}>
              <span className={`r3-turntable${room.nowPlaying ? ' is-playing' : ''}`}>
                <i className="r3-vinyl" />
                <i className="r3-arm" />
              </span>
            </div>
            <div className="r3-cabinet-front" style={out(40, 700, 440, 300, 230)}>
              <i />
              <i />
            </div>
            <div className="r3-cabinet-side" style={side(40, 700, 230, 300)} />
            {room.nowPlaying && (
              <Cover
                thing={room.nowPlaying}
                className="is-sleeve"
                style={out(290, 520, 170, 170, 28)}
                onTap={tapCover('music')}
                tabbable={tabbableOn('music')}
                label={`Now playing: ${room.nowPlaying.title}`}
              />
            )}
            {/* The door: Settings in your room, the way out in theirs */}
            {editable ? (
              <Link
                to="/room/settings"
                replace
                className="r3-door"
                style={at(
                  600,
                  200,
                  230,
                  800,
                  section === 'settings' ? 'translateZ(2px) rotateY(-62deg)' : undefined,
                )}
                tabIndex={tabbableOn('s') ? 0 : -1}
                aria-label="The door: settings"
                onClick={(e) => {
                  if (suppressClick.current || spot !== 'door') {
                    e.preventDefault();
                    if (!suppressClick.current) walkTo('door');
                  }
                }}
              >
                <span className="r3-nameplate">@{profile.username}</span>
                <span className="r3-knob" />
                <span className="r3-door-sign">Settings</span>
              </Link>
            ) : (
              <button
                type="button"
                className="r3-door"
                style={at(600, 200, 230, 800)}
                tabIndex={tabbableOn('s') ? 0 : -1}
                aria-label="Leave the room"
                onClick={reach('door', onLeave)}
              >
                <span className="r3-nameplate">@{profile.username}</span>
                <span className="r3-knob" />
                <span className="r3-door-sign">Leave</span>
              </button>
            )}
          </div>

          {/* West: the bookshelf */}
          <div className="r3-wall is-w" style={{ transform: WALL_FRAME.w }}>
            <div className="r3-skin" style={{ width: ROOM.D, height: ROOM.H }}>
              <div className="r3-bookcase" style={at(230, 130, 840, 840)}>
                {rows.map((books, r) => (
                  <ShelfRow
                    key={r}
                    row={r}
                    top={30 + r * 270}
                    books={books}
                    onTap={tapCover('shelf')}
                    tabbable={tabbableOn('shelf')}
                    addLink={
                      (r === Math.min(2, Math.floor(room.books.length / 5)) &&
                        room.books.length < 15 &&
                        addLink('books', room.empty.books ? 'Add books' : 'Add', 'is-book')) ||
                      null
                    }
                  />
                ))}
              </div>
              <span className="r3-shadow-corners" aria-hidden="true" />
            </div>
            {[130, 382, 652, 922].map((v) => (
              <div key={v} className="r3-shelf" style={flat(230, v, 840, 70)} />
            ))}
            {[382, 652, 922].map((v, i) => (
              <div key={v} className="r3-shelf-edge" style={out(230, v, 840, 26, 70)}>
                {room.authors[i] && (
                  <span className="r3-plaque is-book">{room.authors[i].title}</span>
                )}
              </div>
            ))}
            <div className="r3-case-side" style={side(230, 130, 70, 840)} />
            <div className="r3-case-side is-right" style={side(1070, 130, 70, 840)} />
          </div>
        </div>
      </div>

      {/* The top bar: who lives here, the lighting, close. */}
      <header className="r3-top">
        <button
          type="button"
          className="r3-who"
          onClick={() => setAboutOpen((v) => !v)}
          aria-expanded={aboutOpen}
          aria-label={aboutLabel}
        >
          <Avatar avatarId={profile.avatarId} username={profile.username} size="sm" />
          <span>
            <small>{editable ? 'your room' : 'their room'}</small>
            <strong>@{profile.username}</strong>
          </span>
        </button>
        <div className="r3-top-actions">
          <button
            type="button"
            className="r3-icon"
            aria-label={theme === 'day' ? 'Switch to Night' : 'Switch to Day'}
            onClick={() => setMode(theme === 'day' ? 'night' : 'day')}
          >
            {theme === 'day' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button type="button" className="r3-icon" aria-label="Close room" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
      </header>

      {/* The bottom: turn around (ring) or step back (close-up), with a hint. */}
      {!section && (
        <nav className="r3-nav" aria-label="Look around the room">
          {RING.includes(spot) ? (
            <div className="r3-turn">
              <button
                type="button"
                className="r3-icon"
                aria-label="Turn left"
                onClick={() => turnBy(-1)}
              >
                <ChevronLeft size={22} />
              </button>
              <div className="r3-place" aria-live="polite">
                <strong>{here.label}</strong>
                <span className="r3-dots" aria-hidden="true">
                  {RING.map((r) => (
                    <i key={r} className={r === spot ? 'is-on' : ''} />
                  ))}
                </span>
              </div>
              <button
                type="button"
                className="r3-icon"
                aria-label="Turn right"
                onClick={() => turnBy(1)}
              >
                <ChevronRight size={22} />
              </button>
            </div>
          ) : (
            <div className="r3-turn is-close">
              <button type="button" className="r3-back" onClick={back}>
                <ArrowLeft size={18} aria-hidden="true" /> Step back
              </button>
              <div className="r3-place" aria-live="polite">
                <strong>{here.label}</strong>
              </div>
            </div>
          )}
          <button type="button" className="r3-meet" onClick={() => setAboutOpen(true)}>
            {editable ? (
              <Share2 size={15} aria-hidden="true" />
            ) : (
              <Sparkles size={15} aria-hidden="true" />
            )}
            {editable ? 'Share your room' : `Meet @${profile.username}`}
          </button>
          <p className="r3-hint">
            {!swiped && RING.includes(spot) ? (
              <>
                <Hand size={14} aria-hidden="true" />{' '}
                {finePointer ? 'Drag, or use ← →, to look around' : 'Swipe to look around'}
              </>
            ) : (
              hint
            )}
            {editShade && editable && !room.empty[editShade] && (
              <Link to={`/shades/${editShade}/edit`} className="r3-edit">
                <PenLine size={13} aria-hidden="true" /> Edit
              </Link>
            )}
          </p>
        </nav>
      )}

      {/* About this person (yours: share; theirs: match, fist bump, socials). */}
      {aboutOpen && !section && (
        <div className="r3-sheet is-about" role="dialog" aria-label={aboutLabel}>
          <button
            type="button"
            className="r3-sheet-close r3-icon"
            aria-label="Close"
            onClick={() => setAboutOpen(false)}
          >
            <X size={18} />
          </button>
          {about}
        </div>
      )}

      {/* A section opens on its object: a page off the corkboard, the phone, a note behind the door. */}
      {section && panel && (
        <div
          className={`r3-sheet is-${section}`}
          role="region"
          aria-labelledby="room-section-title"
        >
          {panel}
        </div>
      )}

      {open && (
        <ItemPopover
          item={open.item}
          shade={open.shade}
          anchor={open.anchor}
          onClose={() => setOpen(null)}
          returnFocus={() => lastTrigger.current?.focus({ preventScroll: true })}
        />
      )}
    </section>
  );
};

export default Room3D;
