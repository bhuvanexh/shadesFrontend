import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Hand,
  Moon,
  Palette,
  Pause,
  PenLine,
  Play,
  Plus,
  Radio,
  Share2,
  Smartphone,
  Sparkles,
  StickyNote,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { useUserPlans } from '../../../api/groups';
import { useRoomNotes, useUpdateMe } from '../../../api/users';
import { audioPlayer, playTick, trackKeyOf } from '../../../audio/player';
import useTimeTheme from '../../../theme/useTimeTheme';
import Avatar from '../../../components/data-display/Avatar';
import ItemPopover from '../../../components/shades/ItemPopover';
import StickyNotesSheet from './StickyNotesSheet';
import { ROOM_SKIN_LIST, nextSkinId, skinMeta } from './roomSkins';
import { PIRATE_CRATES } from '../../../radio/stations';
import { playStaticSweep } from '../../../audio/player';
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

// The room (Phases 48–49, spec §8): a person's whole profile as a small 3D room. CSS planes only (no
// 3D engine): four walls, floor and ceiling, furniture as flat boxes. One transform on the world is
// the camera, and the camera always stays inside the room. Swipe (or drag, or the arrows) to turn
// around; tap a piece of furniture to walk up to it; plans, people and settings open on their
// objects (the corkboard, the phone, the door). Decoration never takes a tap.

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

const { W, D, H } = ROOM;
const WALL_FRAME = {
  n: `translate3d(${-W / 2}px, ${-H / 2}px, ${-D / 2}px)`,
  e: `translate3d(${W / 2}px, ${-H / 2}px, ${-D / 2}px) rotateY(-90deg)`,
  s: `translate3d(${W / 2}px, ${-H / 2}px, ${D / 2}px) rotateY(180deg)`,
  w: `translate3d(${-W / 2}px, ${-H / 2}px, ${D / 2}px) rotateY(90deg)`,
};

/** A flat thing in a wall's own space: left/top/width/height in wall px, plus a 3D transform. */
const at = (u, v, w, h, transform) => ({ left: u, top: v, width: w, height: h, transform });
/** A plane parallel to the wall, `depth` px into the room. */
const out = (u, v, w, h, depth) => at(u, v, w, h, `translateZ(${depth}px)`);
/** A horizontal plane (a shelf, a desk top) at height v, from `lift` to `lift + depth` into the room. */
const flat = (u, v, w, depth, lift = 0) =>
  at(u, v, w, depth, `translateZ(${lift}px) rotateX(90deg)`);
/** A side panel at u, reaching `depth` px into the room. */
const side = (u, v, depth, h, lift = 0) =>
  at(u, v, depth, h, `translateZ(${lift}px) rotateY(-90deg)`);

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
  const fill = spines(spineCount(828 - books.length * 140 - (addLink ? 140 : 0)), row);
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

/** Crown moulding and skirting on every wall. */
const Trim = () => (
  <>
    <span className="r3-crown" aria-hidden="true" />
    <span className="r3-skirting" aria-hidden="true" />
    <span className="r3-shadow-corners" aria-hidden="true" />
  </>
);

const Room3D = ({
  profile,
  editable = false,
  previewMode = false,
  skinOverride = null,
  onSkinChange = null,
  section = '',
  onLeave,
  onClose,
  onSection,
  panel,
  about,
  aboutLabel,
}) => {
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const { data: plans } = useUserPlans(profile.username, {
    enabled: Boolean(signedIn && !previewMode && profile.username),
  });
  const { data: notesData } = useRoomNotes(previewMode ? null : profile.username);
  const updateMe = useUpdateMe();
  const { theme, setMode } = useTimeTheme();
  const room = useMemo(() => stock(profile, plans), [profile, plans]);

  const sectionRef = useRef(null);
  const viewRef = useRef(null);
  const worldRef = useRef(null);
  const [size, setSize] = useState(null); // the view's { w, h }
  const [spot, setSpot] = useState(() => SECTION_SPOT[section] || 'room');
  const [yaw, setYaw] = useState(0);
  const [lamp, setLamp] = useState(true);
  const [open, setOpen] = useState(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [skinMenuOpen, setSkinMenuOpen] = useState(false);
  const [localSkin, setLocalSkin] = useState(null);
  const [audioState, setAudioState] = useState(() => audioPlayer.getState());
  const [swiped, setSwiped] = useState(readSwiped);

  const activeSkin = skinOverride || localSkin || profile.roomSkin || 'noir';
  const activeSkinInfo = skinMeta(activeSkin);
  const approvedNotes = notesData?.approved || [];
  const pendingNotesCount = notesData?.pending?.length || 0;

  useEffect(() => audioPlayer.subscribe(setAudioState), []);
  useEffect(() => {
    if (!sectionRef.current) return undefined;
    return audioPlayer.attachBeatTarget(sectionRef.current);
  }, []);

  const roomTrackKey = room.nowPlaying ? trackKeyOf(room.nowPlaying.item || room.nowPlaying) : '';
  const isSpinningAudio =
    Boolean(roomTrackKey) &&
    audioState.status === 'playing' &&
    trackKeyOf(audioState.track) === roomTrackKey;
  const isLoadingAudio =
    Boolean(roomTrackKey) &&
    audioState.status === 'loading' &&
    trackKeyOf(audioState.track) === roomTrackKey;

  const toggleTurntable = (e) => {
    e?.stopPropagation?.();
    if (!room.nowPlaying) return;
    const raw = room.nowPlaying.item || room.nowPlaying;
    audioPlayer.toggle(
      {
        ...raw,
        title: room.nowPlaying.title,
        subtitle: room.nowPlaying.subtitle,
        thumbUrl: room.nowPlaying.thumbUrl,
        source: `room:${profile.username}`,
      },
      { needle: true },
    );
  };

  const pickSkin = (nextId) => {
    playTick();
    setLocalSkin(nextId);
    onSkinChange?.(nextId);
    if (editable && !previewMode && signedIn) {
      updateMe.mutate({ roomSkin: nextId });
    }
  };
  const lastTrigger = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const finePointer = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches,
    [],
  );

  // The room covers the map: tell the map's own animations to rest while it's open.
  useEffect(() => {
    document.documentElement.setAttribute('data-map-covered', '');
    return () => document.documentElement.removeAttribute('data-map-covered');
  }, []);

  // A section in the URL walks to its object.
  useEffect(() => {
    if (SECTION_SPOT[section]) setSpot(SECTION_SPOT[section]);
  }, [section]);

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
    const bottom = phone ? (section ? Math.round(size.h * 0.6) : 150) : 110;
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
  const markSwiped = useCallback(() => {
    setSwiped(true);
    try {
      localStorage.setItem(SWIPED_KEY, '1');
    } catch {
      /* private mode: the hint just shows again next time */
    }
  }, []);
  const turnBy = useCallback(
    (dir) => {
      markSwiped();
      walkTo(turn(spot, dir));
    },
    [spot, walkTo, markSwiped],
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

  // Swipe / drag to turn around. While the finger moves, the camera looks left or right from where
  // it stands (it never moves), then the turn snaps to the next wall.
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
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      d.moving = true;
      viewRef.current?.setPointerCapture?.(e.pointerId);
      viewRef.current?.classList.add('is-dragging');
    }
    if (!reducedMotion() && worldRef.current)
      worldRef.current.style.transform = cameraTransform(
        cam,
        Math.max(-28, Math.min(28, -dx * 0.12)),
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
  const toggleLamp = (e) => {
    if (suppressClick.current) return;
    e.stopPropagation();
    setLamp((v) => !v);
  };

  /** A big invisible tap area over a piece of furniture: one tap walks up to it. */
  const zone = (id, style, label) =>
    !section && spot !== id ? (
      <button
        type="button"
        className="r3-zone"
        style={style}
        tabIndex={facing === SPOTS[id].wall ? 0 : -1}
        aria-label={label}
        onClick={() => !suppressClick.current && walkTo(id)}
      />
    ) : null;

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

  const rows = [0, 1, 2].map((r) => room.books.slice(r * 5, r * 5 + 5));
  const night = theme !== 'day';
  const count = (n, one, many) => `+${n} more ${n === 1 ? one : many}`;
  const words = {
    shelf: room.empty.books
      ? editable
        ? 'Your shelf is waiting for books'
        : 'No books on this shelf yet'
      : room.more.books
        ? count(room.more.books, 'book', 'books')
        : 'Tap a book to open it',
    posters: room.empty.film
      ? editable
        ? 'Put up your first poster'
        : 'No posters up yet'
      : room.more.film
        ? count(room.more.film, 'film', 'films')
        : 'Tap a poster to open it',
    music: room.empty.music
      ? editable
        ? 'Nothing on the turntable yet'
        : 'No records yet'
      : room.more.music
        ? count(room.more.music, 'record', 'records')
        : 'Tap a record to open it',
  };
  const hint = {
    room: 'Tap the desk or the corkboard',
    posters: words.posters,
    corner: editable ? 'Tap the records, or the door for Settings' : 'Tap the records, or the door',
    shelf: words.shelf,
    desk: editable
      ? 'The monitor shows your next plan; the phone, your people'
      : 'The monitor shows their next plan',
    board: 'Tap the board to see the plans',
    phone: 'Tap the phone for your people',
    music: words.music,
    door: editable ? 'Tap the door for Settings' : 'Tap the door to leave',
  }[spot];
  const editShade = { shelf: 'books', posters: 'film', music: 'music', corner: 'music' }[spot];
  const plansText = room.plans.next
    ? room.plans.next.title
    : room.plans.hidden
      ? 'Kept private'
      : !signedIn
        ? 'Sign in to see plans'
        : editable
          ? 'Nothing planned yet'
          : 'No plans yet';

  return (
    <section
      ref={sectionRef}
      className="r3"
      data-lit={night ? 'night' : 'day'}
      data-skin={activeSkin}
      data-lamp={lamp ? 'on' : 'off'}
      data-audio={isSpinningAudio ? 'playing' : undefined}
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
              width: W,
              height: D,
              transform: `translate3d(${-W / 2}px, ${H / 2}px, ${-D / 2}px) rotateX(90deg)`,
            }}
          >
            <span className="r3-window-light" />
            <span className="r3-rug">
              <i />
            </span>
            <span className="r3-floor-glow" />
          </div>
          <div
            className="r3-ceiling"
            style={{
              width: W,
              height: D,
              transform: `translate3d(${-W / 2}px, ${-H / 2}px, ${D / 2}px) rotateX(-90deg)`,
            }}
          >
            <span className="r3-ceiling-light" />
          </div>

          {/* ── North: window, desk, corkboard ── */}
          <div className="r3-wall is-n" style={{ transform: WALL_FRAME.n }}>
            <div className="r3-skin" style={{ width: W, height: H }}>
              <span className="r3-lights" style={at(60, 104, 1080, 70)} aria-hidden="true">
                {Array.from({ length: 15 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left: `${3 + i * 6.7}%`,
                      top: `${Math.sin((i / 14) * Math.PI) * 30 + 4}px`,
                    }}
                  />
                ))}
              </span>
              <span className="r3-clock" style={at(150, 240, 96, 96)} aria-hidden="true">
                <i className="h" />
                <i className="m" />
              </span>
              <span className="r3-frame is-a" style={at(96, 400, 150, 190)} aria-hidden="true" />
              <span className="r3-frame is-b" style={at(130, 620, 110, 120)} aria-hidden="true" />
              <span className="r3-rod" style={at(300, 196, 600, 10)} aria-hidden="true" />
              <span className="r3-curtain is-l" style={at(312, 204, 96, 600)} aria-hidden="true" />
              <span className="r3-curtain is-r" style={at(792, 204, 96, 600)} aria-hidden="true" />
              <div className="r3-window" style={at(380, 232, 440, 470)} aria-hidden="true">
                <span className="r3-sky" />
                <span className="r3-moon" />
                <span className="r3-stars">
                  {Array.from({ length: 16 }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        left: `${(i * 37) % 96}%`,
                        top: `${(i * 23) % 50}%`,
                        animationDelay: `${(i % 5) * 0.7}s`,
                      }}
                    />
                  ))}
                </span>
                <svg className="r3-skyline" viewBox="0 0 440 130" preserveAspectRatio="none">
                  <path d="M0 130V84h26V64h20v20h18V48h16V32h6v16h14v36h22V70l16-11 16 11v14h20V56h12V40l6-9 6 9v16h12v28h26V62h18v-9h12v9h14v22h24V75h22V52h18v32h24V66h16v64Z" />
                  <g className="r3-windows">
                    {[34, 88, 150, 222, 286, 352, 404].map((x, i) => (
                      <rect key={x} x={x} y={92 + (i % 3) * 10} width="5" height="6" />
                    ))}
                  </g>
                </svg>
                <span className="r3-pane" />
              </div>
              <span className="r3-sill" style={at(366, 700, 468, 20)} aria-hidden="true" />
              <span className="r3-succulent" style={at(398, 652, 52, 50)} aria-hidden="true" />
              <button
                type="button"
                className="r3-board"
                style={at(920, 270, 240, 330)}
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
                        : 'Tap to slap a sticky note'}
                  </span>
                )}
                {approvedNotes.slice(0, 4).map((n, idx) => (
                  <span
                    key={n.id}
                    className={`r3-postit is-${n.color} n${idx}`}
                    style={{ '--tilt': `${n.tilt || 0}deg` }}
                    title={`${n.text} — ${n.authorName}`}
                  >
                    <b>{n.text}</b>
                    <i>— {n.authorName}</i>
                  </span>
                ))}
                <span className="r3-pin p1" />
                <span className="r3-pin p2" />
                <span className="r3-polaroid" />
              </button>
              <span className="r3-glow" style={at(160, 520, 620, 560)} aria-hidden="true" />
              <Trim />
            </div>
            <div className="r3-decor r3-plant" style={out(60, 860, 190, 340, 130)}>
              <svg viewBox="0 0 190 340" aria-hidden="true">
                <path className="leaf" d="M95 200C66 140 32 128 18 82c40 9 68 46 77 118Z" />
                <path className="leaf" d="M95 200c12-70 46-104 80-128-2 52-34 98-80 128Z" />
                <path className="leaf" d="M95 205C90 130 100 72 124 24c12 58 0 128-29 181Z" />
                <path className="leaf dark" d="M95 212c-36-34-72-34-92-22 28 24 64 28 92 22Z" />
                <path className="leaf dark" d="M95 210c30-26 64-30 90-18-26 22-60 26-90 18Z" />
                <path className="pot" d="M50 220h90l-12 116H62Z" />
                <path className="rim" d="M44 214h102v16H44Z" />
              </svg>
            </div>
            {/* The desk */}
            <div className="r3-desk-top" style={flat(330, 860, 540, 280)}>
              <span className="r3-lamp-pool" />
              <span className="r3-notebook" />
            </div>
            <div className="r3-desk-front" style={out(330, 860, 540, 36, 280)}>
              <i />
            </div>
            <div className="r3-decor r3-leg" style={out(348, 896, 16, 304, 262)} />
            <div className="r3-decor r3-leg" style={out(836, 896, 16, 304, 262)} />
            <div className="r3-decor r3-leg is-back" style={out(348, 896, 16, 304, 26)} />
            <div className="r3-decor r3-leg is-back" style={out(836, 896, 16, 304, 26)} />
            <button
              type="button"
              className="r3-monitor"
              style={out(450, 650, 300, 196, 80)}
              tabIndex={tabbableOn('n') ? 0 : -1}
              aria-label={room.plans.next ? `Up next: ${room.plans.next.title}` : 'Plans'}
              onClick={reach(['desk', 'phone', 'board'], () => onSection?.('plans'))}
            >
              <span className="r3-screen">
                <small>{room.plans.next ? 'up next' : 'plans'}</small>
                <strong>{plansText}</strong>
                {room.plans.next && <em>{ticketDate(room.plans.next.startsAt)}</em>}
              </span>
            </button>
            <div className="r3-decor r3-stand" style={out(584, 844, 32, 18, 84)} />
            <button
              type="button"
              className="r3-lamp"
              style={out(342, 676, 110, 184, 92)}
              tabIndex={tabbableOn('n') ? 0 : -1}
              aria-label={lamp ? 'Switch the lamp off' : 'Switch the lamp on'}
              aria-pressed={lamp}
              onClick={toggleLamp}
            >
              <svg viewBox="0 0 110 184" aria-hidden="true">
                <path className="arm" d="M30 180h50M55 180V124L30 74l40-30" />
                <path className="shade" d="M52 24l40 8-14 38-40-6Z" />
                <circle className="bulb" cx="62" cy="64" r="9" />
              </svg>
            </button>
            {editable ? (
              <button
                type="button"
                className="r3-phone"
                style={out(760, 778, 52, 82, 172)}
                tabIndex={tabbableOn('n') ? 0 : -1}
                aria-label="Your phone: people, fist bumps and connections"
                onClick={reach(['desk', 'phone'], () => onSection?.('people'))}
              >
                <Smartphone aria-hidden="true" />
              </button>
            ) : (
              <span className="r3-decor r3-phone is-decor" style={out(760, 778, 52, 82, 172)} />
            )}
            <span className="r3-decor r3-mug" style={out(822, 810, 40, 50, 206)}>
              <i className="steam" />
              <i className="steam" />
            </span>
            {/* A stool at the desk */}
            <div
              className="r3-decor r3-stool-seat"
              data-hide="e w"
              style={flat(530, 990, 140, 140, 390)}
            />
            <div
              className="r3-decor r3-stool-leg"
              data-hide="e w"
              style={out(546, 1000, 10, 200, 404)}
            />
            <div
              className="r3-decor r3-stool-leg"
              data-hide="e w"
              style={out(644, 1000, 10, 200, 404)}
            />
            <div
              className="r3-decor r3-stool-leg"
              data-hide="e w"
              style={out(595, 1000, 10, 200, 516)}
            />
            {/* Two areas, so the lamp stays switchable from across the room. */}
            {zone('desk', out(462, 620, 418, 250, 300), 'Walk up to the desk')}
            {zone('desk', out(320, 870, 560, 330, 300), 'Walk up to the desk')}
          </div>

          {/* ── East: the poster wall, the bed, a floor lamp ── */}
          <div className="r3-wall is-e" style={{ transform: WALL_FRAME.e }}>
            <div className="r3-skin" style={{ width: D, height: H }}>
              <div className="r3-posters" style={at(250, 210, 920, 570)}>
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
                <span className="r3-plaque is-film" style={at(660, 806, 480, 36)}>
                  {room.directors.map((n) => n.title).join(' · ')}
                </span>
              )}
              <span className="r3-headboard" style={at(0, 760, 600, 190)} aria-hidden="true" />
              <Trim />
            </div>
            <div className="r3-decor r3-bed-top" data-hide="s w" style={flat(0, 950, 600, 460)}>
              <span className="r3-pillow" />
              <span className="r3-blanket" />
              <span className="r3-throw" />
            </div>
            <div
              className="r3-decor r3-bed-front"
              data-hide="s w"
              style={out(0, 950, 600, 250, 460)}
            />
            <div className="r3-decor r3-bed-end" data-hide="s w" style={side(600, 950, 460, 250)} />
            {/* The nightstand and its little lamp */}
            <div className="r3-decor r3-stand-top" style={flat(630, 1030, 140, 170)} />
            <div className="r3-decor r3-stand-front" style={out(630, 1030, 140, 170, 170)}>
              <i />
            </div>
            <div className="r3-decor r3-mini-lamp" style={out(656, 916, 80, 114, 70)} />
            {/* A floor lamp in the corner */}
            <div className="r3-decor r3-floor-lamp" style={out(1250, 620, 100, 580, 90)}>
              <svg viewBox="0 0 100 580" aria-hidden="true">
                <path className="pole" d="M50 120V570M20 572h60" />
                <path className="lampshade" d="M18 24h64l12 96H6Z" />
              </svg>
            </div>
          </div>

          {/* ── South: the music corner and the door ── */}
          <div className="r3-wall is-s" style={{ transform: WALL_FRAME.s }}>
            <div className="r3-skin" style={{ width: W, height: H }}>
              <span className="r3-plank" style={at(96, 560, 510, 18)} />
              <div className="r3-records" style={at(112, 436, 480, 124)}>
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
                <span className="r3-plaque is-music" style={at(170, 600, 360, 36)}>
                  {room.artists.map((n) => n.title).join(' · ')}
                </span>
              )}
              <span className="r3-frame is-c" style={at(250, 230, 200, 140)} aria-hidden="true" />
              <span className="r3-doorway" style={at(808, 318, 264, 882)} />
              <Trim />
            </div>
            {/* The cabinet: speakers, the turntable, the record you're playing */}
            <div className="r3-cabinet-top" style={flat(110, 880, 480, 240)}>
              <button
                type="button"
                className={`r3-turntable${room.nowPlaying ? ' is-playing' : ''}${isSpinningAudio ? ' is-audio-live' : ''}`}
                onClick={room.nowPlaying ? toggleTurntable : undefined}
                tabIndex={room.nowPlaying && tabbableOn('s') ? 0 : -1}
                aria-label={
                  room.nowPlaying
                    ? isSpinningAudio
                      ? `Pause ${room.nowPlaying.title}`
                      : `Drop needle on ${room.nowPlaying.title}`
                    : 'Turntable'
                }
              >
                <i className="r3-vinyl" />
                <i className="r3-arm" />
              </button>
            </div>
            <div className="r3-cabinet-front" style={out(110, 880, 480, 320, 240)}>
              <i />
              <i />
            </div>
            <div className="r3-decor r3-cabinet-side" style={side(110, 880, 240, 320)} />
            <div className="r3-decor r3-speaker" style={out(124, 742, 74, 138, 34)} />
            <div className="r3-decor r3-speaker" style={out(502, 742, 74, 138, 34)} />
            {room.nowPlaying && (
              <Cover
                thing={room.nowPlaying}
                className="is-sleeve"
                style={out(258, 706, 168, 168, 30)}
                onTap={tapCover('music')}
                tabbable={tabbableOn('music')}
                label={`Now playing: ${room.nowPlaying.title}`}
              />
            )}
            {/* A crate of records on the floor */}
            <div className="r3-decor r3-crate-front" style={out(630, 1086, 150, 114, 160)} />
            <div className="r3-decor r3-crate-records" style={out(640, 1040, 130, 60, 96)} />
            {zone('music', out(96, 420, 520, 780, 250), 'Walk up to the music corner')}
            {/* The door: Settings in your room, the way out in theirs */}
            {editable ? (
              <Link
                to="/room/settings"
                replace
                className="r3-door"
                style={at(
                  820,
                  330,
                  240,
                  870,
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
                style={at(820, 330, 240, 870)}
                tabIndex={tabbableOn('s') ? 0 : -1}
                aria-label="Leave the room"
                onClick={reach('door', onLeave)}
              >
                <span className="r3-nameplate">@{profile.username}</span>
                <span className="r3-knob" />
                <span className="r3-door-sign">Leave</span>
              </button>
            )}
            <button
              type="button"
              className="r3-switch"
              style={out(1094, 690, 40, 60, 3)}
              tabIndex={tabbableOn('s') ? 0 : -1}
              aria-label={lamp ? 'Switch the lights off' : 'Switch the lights on'}
              aria-pressed={lamp}
              onClick={toggleLamp}
            >
              <i />
            </button>
          </div>

          {/* ── West: the bookcase ── */}
          <div className="r3-wall is-w" style={{ transform: WALL_FRAME.w }}>
            <div className="r3-skin" style={{ width: D, height: H }}>
              <span className="r3-frame is-d" style={at(70, 400, 130, 170)} aria-hidden="true" />
              <div className="r3-bookcase" style={at(260, 180, 880, 1000)}>
                <span className="r3-case-decor" aria-hidden="true">
                  <i className="globe" />
                  <i className="photo" />
                  <i className="pot" />
                  <i className="stack" />
                </span>
                {rows.map((books, r) => (
                  <ShelfRow
                    key={r}
                    row={r}
                    top={250 + r * 245}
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
              <Trim />
            </div>
            {[180, 410, 655, 900, 1145].map((v) => (
              <div key={v} className="r3-decor r3-shelf" style={flat(260, v, 880, 72)} />
            ))}
            {[655, 900, 1145].map((v, i) => (
              <div key={v} className="r3-decor r3-shelf-edge" style={out(260, v, 880, 26, 72)}>
                {room.authors[i] && (
                  <span className="r3-plaque is-book">{room.authors[i].title}</span>
                )}
              </div>
            ))}
            <div className="r3-decor r3-case-side" style={side(260, 180, 72, 1000)} />
            <div className="r3-decor r3-case-side is-right" style={side(1140, 180, 72, 1000)} />
            <div className="r3-decor r3-trailing" style={out(310, 70, 150, 120, 40)}>
              <svg viewBox="0 0 150 120" aria-hidden="true">
                <path className="leaf" d="M40 70c-20 10-30 30-26 48 10-14 22-26 26-48Z" />
                <path className="leaf" d="M70 72c-6 16-4 32 6 44 4-16 0-30-6-44Z" />
                <path className="leaf dark" d="M100 70c14 12 20 28 16 44-10-12-16-26-16-44Z" />
                <path className="pot" d="M36 40h80l-8 34H44Z" />
              </svg>
            </div>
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
          <div className="r3-skin-wrap">
            <button
              type="button"
              className="r3-skin-pill"
              aria-label={`Room vibe: ${activeSkinInfo.label}`}
              aria-expanded={skinMenuOpen}
              onClick={() => setSkinMenuOpen((v) => !v)}
              onDoubleClick={() => pickSkin(nextSkinId(activeSkin))}
            >
              <span
                className="r3-skin-dot"
                style={{ background: activeSkinInfo.swatch }}
                aria-hidden="true"
              />
              <Palette size={14} aria-hidden="true" />
              <span className="r3-skin-label">{activeSkinInfo.label}</span>
            </button>
            {skinMenuOpen && (
              <div className="r3-skin-menu" role="menu" aria-label="Choose room pop-culture vibe">
                {ROOM_SKIN_LIST.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={activeSkin === s.id}
                    className={`r3-skin-opt${activeSkin === s.id ? ' is-on' : ''}`}
                    onClick={() => {
                      pickSkin(s.id);
                      setSkinMenuOpen(false);
                    }}
                  >
                    <span className="r3-skin-dot" style={{ background: s.swatch }} />
                    <span>
                      <strong>{s.label}</strong>
                      <small>{s.era}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="r3-icon"
            title="Tune into Delhi Night Radio (98.3 FM)"
            aria-label="Play Delhi Night Radio"
            onClick={() => {
              playStaticSweep();
              const crate = PIRATE_CRATES['98.3'];
              const pick = crate[Math.floor(Math.random() * crate.length)];
              audioPlayer.play({ ...pick, source: 'radio:98.3' });
            }}
          >
            <Radio size={17} />
          </button>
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

      {/* Floating vinyl needle bar: 1-tap audio for IG-bio visitors & owners */}
      {room.nowPlaying && !section && (
        <button
          type="button"
          className={`r3-vinyl-pill${isSpinningAudio ? ' is-spinning' : ''}`}
          onClick={toggleTurntable}
          aria-pressed={isSpinningAudio}
        >
          <Disc3 size={16} className="r3-vinyl-pill-disc" aria-hidden="true" />
          <span className="r3-vinyl-pill-text">
            <small>
              {isLoadingAudio
                ? 'Dropping needle…'
                : isSpinningAudio
                  ? 'Now spinning in room'
                  : 'Tap to drop needle'}
            </small>
            <strong>{room.nowPlaying.title}</strong>
          </span>
          {isSpinningAudio ? <Pause size={14} /> : <Play size={14} />}
        </button>
      )}

      {/* The bottom: turn around (ring) or step back (close-up), with a hint. */}
      {!section && (
        <nav className="r3-nav" aria-label="Look around the room">
          <div className="r3-action-row">
            {!previewMode && (
              <button
                type="button"
                className="r3-meet"
                onClick={() => {
                  setNotesOpen(false);
                  setAboutOpen(true);
                }}
              >
                {editable ? (
                  <Share2 size={15} aria-hidden="true" />
                ) : (
                  <Sparkles size={15} aria-hidden="true" />
                )}
                {editable ? 'Share your room' : `Meet @${profile.username}`}
              </button>
            )}
            {!previewMode && (
              <button
                type="button"
                className="r3-meet is-note-btn"
                onClick={() => {
                  setAboutOpen(false);
                  setNotesOpen((v) => !v);
                }}
              >
                <StickyNote size={15} aria-hidden="true" />
                {editable ? 'Sticky notes' : 'Leave a note'}
                {editable && pendingNotesCount > 0 && (
                  <span className="r3-note-badge">{pendingNotesCount}</span>
                )}
              </button>
            )}
            {!editable && !previewMode && (
              <Link to="/build" className="r3-meet is-build-cta">
                <Zap size={14} aria-hidden="true" /> Build yours in 15s
              </Link>
            )}
          </div>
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

      {notesOpen && !section && !previewMode && (
        <StickyNotesSheet
          username={profile.username}
          isSelf={editable}
          notesData={notesData}
          onClose={() => setNotesOpen(false)}
        />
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
