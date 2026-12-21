import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  BookOpen,
  Clapperboard,
  Disc3,
  DoorOpen,
  Lamp,
  Map,
  PenLine,
  Settings2,
  Smartphone,
  Ticket,
} from 'lucide-react';
import { useUserPlans } from '../../../api/groups';
import useTimeTheme from '../../../theme/useTimeTheme';
import ItemPopover from '../../../components/shades/ItemPopover';
import { roomPlanes } from './sceneArt';
import useRoomDepth from './useRoomDepth';
import { ROOM_H, ROOM_W, ZONES } from './slots';
import { furnish, sectionZone, startScroll, ticketDate, zoneOfSlot, zoomTo } from './sceneLogic';
import './scene.css';

// The room (Phase 45, spec §8): a person's shades as an actual room. The art is one inline SVG (our
// own, from the art kit); covers, plaques, tickets and the monitor are HTML placed on its slots, so
// they stay sharp and tappable. Overview → tap a part of the room to walk up to it (a CSS zoom) →
// tap a cover for its card. Phones see the room at full height and pan sideways.

const pct = (slot) => ({
  left: `${(slot.x / ROOM_W) * 100}%`,
  top: `${(slot.y / ROOM_H) * 100}%`,
  width: `${(slot.w / ROOM_W) * 100}%`,
  height: `${(slot.h / ROOM_H) * 100}%`,
  '--tilt': `${slot.rotate || 0}deg`,
});
const box = (x, y, w, h) => pct({ x, y, w, h, rotate: 0 });

const SHADE_WORDS = {
  books: { one: 'book', many: 'books', add: 'Add books', empty: 'The shelf is empty' },
  film: { one: 'film', many: 'films', add: 'Add films', empty: 'No posters up yet' },
  music: { one: 'record', many: 'records', add: 'Add music', empty: 'No records yet' },
};

const Thing = ({ thing, onTap, focusable }) => {
  const label = `${thing.title}${thing.subtitle ? `, ${thing.subtitle}` : ''}`;
  return (
    <button
      type="button"
      className={`rs-thing is-${thing.kind} is-${thing.slot.kind}`}
      style={pct(thing.slot)}
      tabIndex={focusable ? 0 : -1}
      aria-label={label}
      onClick={(e) => onTap(e.currentTarget, thing)}
    >
      {thing.kind === 'plaque' ? (
        <span className="rs-plaque">{thing.title}</span>
      ) : thing.thumbUrl ? (
        <img
          src={thing.thumbUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="rs-noart">{thing.title}</span>
      )}
    </button>
  );
};

const RoomScene = ({ profile, editable = false, onLeave, section = '' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const { data: plans } = useUserPlans(profile.username, { enabled: signedIn });
  const { theme } = useTimeTheme();
  const room = useMemo(() => furnish(profile, plans), [profile, plans]);
  const base = editable ? '/room' : `/u/${profile.username}`;

  const viewRef = useRef(null);
  const stageRef = useRef(null);
  const worldRef = useRef(null);
  const [size, setSize] = useState(null); // { stage: {w,h}, view: {w,h} }
  const [zone, setZone] = useState(null);
  const [scrollX, setScrollX] = useState(0);
  const [lamp, setLamp] = useState(true);
  const [open, setOpen] = useState(null);
  const lastTrigger = useRef(null);
  const placed = useRef(false);
  const directory = useRef(null);
  const activeZone = sectionZone(section) || zone;
  useRoomDepth(viewRef, worldRef, activeZone);
  useEffect(() => {
    setOpen(null);
    setZone(location.state?.roomZone || null);
    setScrollX(viewRef.current?.scrollLeft || 0);
  }, [section, location.state]);

  // Measure the view and the stage (the room at the view's height on phones, its width on desktop).
  useLayoutEffect(() => {
    const view = viewRef.current;
    const stage = stageRef.current;
    if (!view || !stage) return undefined;
    const measure = () => {
      const next = {
        view: { w: view.clientWidth, h: view.clientHeight },
        stage: { w: stage.offsetWidth, h: stage.offsetHeight },
      };
      setSize(next);
      if (!placed.current && next.stage.w > next.view.w) {
        placed.current = true;
        view.scrollLeft = startScroll(next.stage.w, next.view.w);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(view);
    return () => ro.disconnect();
  }, []);

  const walkTo = useCallback((id) => {
    setScrollX(viewRef.current?.scrollLeft || 0);
    setOpen(null);
    setZone(id);
  }, []);
  const back = useCallback(() => {
    setOpen(null);
    setZone(null);
  }, []);

  useEffect(() => {
    if (!zone && !section) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !open) {
        e.preventDefault();
        if (section) navigate(base);
        else back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zone, section, open, back, navigate, base]);

  const tapThing = (button, thing) => {
    const z = zoneOfSlot(thing.slot);
    if (zone !== z) {
      walkTo(z);
      return;
    }
    lastTrigger.current = button;
    setOpen((cur) =>
      cur?.item === thing.item
        ? null
        : { item: thing.item, shade: thing.shade, anchor: button.getBoundingClientRect() },
    );
  };

  const t = activeZone && size ? zoomTo(ZONES[activeZone], size.stage, size.view) : null;
  const stageStyle = {
    '--u': size ? `${size.stage.w / ROOM_W}px` : '0.4px',
    transform: t ? `translate(${t.x + scrollX}px, ${t.y}px) scale(${t.scale})` : undefined,
  };
  const zoneInfo = zone ? ZONES[zone] : null;
  const words = zoneInfo?.shade ? SHADE_WORDS[zoneInfo.shade] : null;
  const more = zoneInfo?.shade ? room.more[zoneInfo.shade] : 0;
  const empty = zoneInfo?.shade ? room.empty[zoneInfo.shade] : false;
  const goPlans = () => navigate(`${base}/plans`);
  const visit = (id) => {
    if (directory.current) directory.current.open = false;
    if (section) navigate(base, { state: { roomZone: id } });
    if (!section) walkTo(id);
  };

  return (
    <section
      className="rs"
      data-lit={theme === 'day' ? 'day' : 'night'}
      data-lamp={lamp ? 'on' : 'off'}
      data-zoom={activeZone || undefined}
      data-section={section || undefined}
      aria-label={`@${profile.username}’s room`}
    >
      <div className="rs-view" ref={viewRef} inert={section ? true : undefined}>
        <div className="rs-stage" ref={stageRef} style={stageStyle}>
          <div className="rs-world" ref={worldRef}>
            {roomPlanes.map((art, i) => (
              <div
                key={i}
                className={`rs-art rs-plane-${i}`}
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: art }}
              />
            ))}
            <div className="rs-side-wall" aria-hidden="true" />
            <div className="rs-floor-plane" aria-hidden="true" />
            <div className="rs-lamp-cone" aria-hidden="true" />

            {room.things.map((thing) => (
              <Thing
                key={thing.slot.id}
                thing={thing}
                onTap={tapThing}
                focusable={zone === zoneOfSlot(thing.slot)}
              />
            ))}

            {/* The corkboard: upcoming plans as tickets. */}
            {room.plans.tickets.map(({ slot, event }) => (
              <button
                key={slot.id}
                type="button"
                className="rs-ticket"
                style={pct(slot)}
                tabIndex={zone === 'board' ? 0 : -1}
                onClick={() => (zone === 'board' ? goPlans() : walkTo('board'))}
                aria-label={`${event.title}, ${ticketDate(event.startsAt)}`}
              >
                <span className="rs-ticket-date">{ticketDate(event.startsAt)}</span>
                <span className="rs-ticket-title">{event.title}</span>
              </button>
            ))}

            {/* The monitor: the next plan. */}
            <button
              type="button"
              className="rs-screen"
              style={box(1043, 622, 320, 200)}
              tabIndex={zone === 'desk' ? 0 : -1}
              onClick={() => (zone === 'desk' ? goPlans() : walkTo('desk'))}
              aria-label={room.plans.next ? `Up next: ${room.plans.next.title}` : 'Plans'}
            >
              <span className="rs-screen-kicker">{room.plans.next ? 'up next' : 'plans'}</span>
              <span className="rs-screen-title">
                {room.plans.next
                  ? room.plans.next.title
                  : room.plans.hidden
                    ? 'Kept private'
                    : !signedIn
                      ? 'Sign in to see plans'
                      : editable
                        ? 'Nothing planned yet'
                        : 'No plans yet'}
              </span>
              {room.plans.next && (
                <span className="rs-screen-date">{ticketDate(room.plans.next.startsAt)}</span>
              )}
            </button>

            {/* Your phone on the desk: fist bumps and connections. */}
            {editable && (
              <Link
                to="/room/people"
                className="rs-phone"
                style={box(1450, 777, 45, 95)}
                tabIndex={zone === 'desk' ? 0 : -1}
                aria-label="People: fist bumps and connections"
              >
                <Smartphone aria-hidden="true" />
              </Link>
            )}

            {/* The lamp switches; the door is Settings in your room and the way out in theirs. */}
            <button
              type="button"
              className="rs-lamp"
              style={box(900, 650, 110, 230)}
              aria-label={lamp ? 'Switch the lamp off' : 'Switch the lamp on'}
              aria-pressed={lamp}
              tabIndex={zone === 'desk' || !zone ? 0 : -1}
              onClick={() => setLamp((v) => !v)}
            >
              <Lamp aria-hidden="true" />
            </button>
            {editable ? (
              <Link
                to="/room/settings"
                className="rs-door"
                style={box(2290, 95, 110, 820)}
                tabIndex={zone ? -1 : 0}
                aria-label="Settings"
              >
                <span className="rs-door-sign">Settings</span>
              </Link>
            ) : (
              <button
                type="button"
                className="rs-door"
                style={box(2290, 95, 110, 820)}
                tabIndex={zone ? -1 : 0}
                aria-label="Leave the room"
                onClick={onLeave}
              >
                <span className="rs-door-sign">
                  <DoorOpen aria-hidden="true" /> Leave
                </span>
              </button>
            )}

            {/* Small signs of life. */}
            <span className="rs-steam" style={box(1376, 720, 40, 90)} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {room.nowPlaying && (
              <span className="rs-vinyl" style={box(1953, 555, 130, 130)} aria-hidden="true">
                <i />
              </span>
            )}
            <span className="rs-shade" aria-hidden="true" />

            {/* The overview: each part of the room is one big button. */}
            {!activeZone &&
              Object.entries(ZONES)
                .filter(([id]) => id !== 'door')
                .map(([id, z]) => (
                  <button
                    key={id}
                    type="button"
                    className="rs-zone"
                    style={box(z.x, z.y, z.w, z.h)}
                    aria-label={`Walk up to ${z.label}`}
                    onClick={() => (id === 'board' ? goPlans() : walkTo(id))}
                  >
                    <span className="rs-zone-label">
                      {id === 'shelf' ? (
                        <BookOpen size={16} />
                      ) : id === 'posters' ? (
                        <Clapperboard size={16} />
                      ) : id === 'music' ? (
                        <Disc3 size={16} />
                      ) : id === 'board' ? (
                        <Ticket size={16} />
                      ) : (
                        <Lamp size={16} />
                      )}
                      {id === 'board'
                        ? 'Plans'
                        : id === 'shelf'
                          ? 'Books'
                          : id === 'posters'
                            ? 'Films'
                            : id === 'music'
                              ? 'Music'
                              : 'The desk'}
                    </span>
                  </button>
                ))}
          </div>
        </div>
      </div>

      <details className="rs-directory" ref={directory}>
        <summary>
          <Map size={17} aria-hidden="true" /> Explore the room
        </summary>
        <nav aria-label="Places in the room">
          <button type="button" onClick={() => visit('shelf')}>
            <BookOpen size={18} /> Bookshelf <span>Books</span>
          </button>
          <button type="button" onClick={() => visit('posters')}>
            <Clapperboard size={18} /> Poster wall <span>Films</span>
          </button>
          <button type="button" onClick={() => visit('music')}>
            <Disc3 size={18} /> Record corner <span>Music</span>
          </button>
          <Link
            to={`${base}/plans`}
            onClick={() => {
              directory.current.open = false;
            }}
          >
            <Ticket size={18} /> Corkboard <span>Plans</span>
          </Link>
          {editable && (
            <Link
              to="/room/people"
              onClick={() => {
                directory.current.open = false;
              }}
            >
              <Smartphone size={18} /> Desk phone <span>People</span>
            </Link>
          )}
          {editable ? (
            <Link
              to="/room/settings"
              onClick={() => {
                directory.current.open = false;
              }}
            >
              <Settings2 size={18} /> Door note <span>Settings</span>
            </Link>
          ) : (
            <button type="button" onClick={onLeave}>
              <DoorOpen size={18} /> The door <span>Leave</span>
            </button>
          )}
        </nav>
      </details>
      {zone && !section ? (
        <div className="rs-bar">
          <button type="button" className="rs-back" onClick={back}>
            <ArrowLeft size={16} aria-hidden="true" /> The room
          </button>
          <span className="rs-bar-label">{zoneInfo.label}</span>
          {words && empty && (
            <span className="rs-bar-note">
              {words.empty}
              {editable ? '.' : ' here.'}
            </span>
          )}
          {words && more > 0 && (
            <span className="rs-bar-note">
              +{more} more {more === 1 ? words.one : words.many}
            </span>
          )}
          {words && editable && (
            <Link to={`/shades/${zoneInfo.shade}/edit`} className="rs-edit">
              <PenLine size={14} aria-hidden="true" /> {empty ? words.add : 'Edit'}
            </Link>
          )}
        </div>
      ) : (
        !section && (
          <p className="rs-hint">
            A room made of everything you love. <span>Pan to explore. Tap to step closer.</span>
          </p>
        )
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

export default RoomScene;
