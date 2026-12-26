import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  BookOpen,
  Clapperboard,
  Disc3,
  Lightbulb,
  LightbulbOff,
  MoreHorizontal,
  Pause,
  PenLine,
  Play,
  Settings2,
  Share2,
  Sparkles,
  StickyNote,
  Ticket,
  UsersRound,
  X,
} from 'lucide-react';
import { useUserPlans } from '../../../api/groups';
import { useRoomNotes, usersApi } from '../../../api/users';
import { appleMusicUrl } from '../../../api/itunes';
import AppleMusicLink from '../../../audio/AppleMusicLink';
import { audioPlayer, playTick, trackKeyOf } from '../../../audio/player';
import { coverFor } from '../../../utils/coverSize';
import StickyNotesSheet from './StickyNotesSheet';
import { MOODS, SLOTS, moodOf, screenText, stock } from './contents';
import { objectWords } from './roomTaste';
import Stage from './Stage';
import useDiorama, { stillMotion } from './useDiorama';
import RoomShare from './RoomShare';

// The room (Phase 54, spec §8): a person's whole profile as one lit 3D room. This is the page around
// it: the name, the bar, the sheets. The room itself is engine.js, kept in step by useDiorama.js.

const SHELVES = {
  music: { shade: 'music', title: 'Records', add: 'Add music', none: 'No records yet' },
  films: { shade: 'film', title: 'Films', add: 'Add films', none: 'No films up yet' },
  books: { shade: 'books', title: 'Books', add: 'Add books', none: 'No books yet' },
};
const DOCK = [
  { id: 'music', label: 'Records', icon: Disc3 },
  { id: 'films', label: 'Films', icon: Clapperboard },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'plans', label: 'Plans', icon: Ticket },
  { id: 'notes', label: 'Notes', icon: StickyNote },
];
/** Which part of the room a page of the profile opens at. */
const SECTION_VIEW = { plans: 'plans', people: 'plans', settings: 'room' };
const trackOf = (thing, username) => ({
  ...(thing.item || thing),
  title: thing.title,
  subtitle: thing.subtitle,
  thumbUrl: thing.thumbUrl,
  source: `room:${username}`,
});

const Rail = ({ items, picked, onPick, square }) => {
  const rail = useRef(null);
  const at = useRef(null);
  useEffect(() => {
    // Only the rail scrolls (scrollIntoView would also nudge the page while the sheet slides in).
    const [r, b] = [rail.current, at.current];
    if (r && b)
      r.scrollTo({
        left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2,
        behavior: stillMotion() ? 'auto' : 'smooth',
      });
  }, [picked]);
  return (
    <div className={`dio-rail${square ? ' is-square' : ''}`} ref={rail}>
      {items.map((thing, i) => (
        <button
          key={thing.key}
          type="button"
          ref={i === picked ? at : undefined}
          aria-current={i === picked}
          aria-label={thing.title}
          onClick={() => onPick(i)}
        >
          {thing.thumbUrl ? (
            <img
              src={coverFor(thing.thumbUrl, 92)}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span>{thing.title}</span>
          )}
        </button>
      ))}
    </div>
  );
};

const Diorama = ({
  profile,
  editable = false,
  section = '',
  onClose,
  onSection,
  panel,
  about,
  aboutLabel,
}) => {
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const { username } = profile;
  const { data: plans } = useUserPlans(username, {
    enabled: Boolean(signedIn && username),
  });
  const { data: notes } = useRoomNotes(username);
  const navigate = useNavigate();
  const room = useMemo(() => stock(profile, plans), [profile, plans]);

  const host = useRef(null);
  const sheetRef = useRef(null);
  const footRef = useRef(null);
  const opener = useRef(null);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(null); // 'music' | 'films' | 'books' | 'notes' | 'about'
  const [index, setIndex] = useState(0);
  const [lamps, setLamps] = useState(true);
  const [menu, setMenu] = useState(false);
  const [ownMood, setOwnMood] = useState(null);
  const [audio, setAudio] = useState(() => audioPlayer.getState());

  const [said, setSaid] = useState(null); // why an object is here, for a few seconds

  const mood = moodOf(ownMood || profile.roomSkin);
  const sheet = section || open;
  const view = section ? SECTION_VIEW[section] : SHELVES[open] || open === 'notes' ? open : 'room';
  const shelf = SHELVES[open];
  const things = shelf ? room[open] : [];
  const thing = things[index] || null;
  const waiting = notes?.pending?.length || 0;

  const pinned = notes?.approved;
  const contents = useMemo(
    () => ({
      films: room.films,
      books: room.books,
      music: room.music,
      notes: (pinned || []).slice(0, SLOTS.notes),
      notesEmpty: editable ? 'Notes from visitors go here' : 'Leave the first note',
      screen: screenText(room, { signedIn, editable }),
      stubs: plans?.visible ? plans.past?.length || 0 : 0,
      editable,
    }),
    [room, pinned, editable, signedIn, plans],
  );
  const tapped = useRef(null);
  const { dio, ready, flat, objects } = useDiorama({
    host,
    profile,
    sign: `@${username}`,
    contents,
    mood,
    lamps,
    view,
    boxes: [sheetRef, footRef],
    layout: `${sheet || ''}`,
    insets: (wide) => {
      const box = sheetRef.current;
      if (!box) return { top: wide ? 76 : 104, bottom: (footRef.current?.offsetHeight || 0) + 22 };
      return wide
        ? { top: 30, bottom: 30, right: box.offsetWidth + 40 }
        : { top: section ? 20 : 70, bottom: box.offsetHeight + 8 };
    },
    onTap: (id, item) => tapped.current?.(id, item),
    onFirstTouch: () => setTouched(true),
  });
  useEffect(() => {
    if (ready) dio.current.pick(shelf && things.length ? open : null, index);
  }, [dio, ready, shelf, open, index, things.length]);

  // ── Moving about ──
  const close = useCallback(() => {
    if (section) onSection?.('');
    setOpen(null);
    setMenu(false);
    opener.current?.focus?.({ preventScroll: true });
  }, [section, onSection]);
  const go = useCallback(
    (id, i = 0) => {
      setTouched(true);
      setMenu(false);
      if (id === 'plans') {
        setOpen(null);
        onSection?.('plans');
        return;
      }
      if (section) onSection?.('');
      setIndex(i);
      setOpen(id);
    },
    [section, onSection],
  );
  const fromButton = (id) => (e) => {
    opener.current = e.currentTarget;
    go(id);
  };
  tapped.current = (id, item) => {
    if (menu) {
      setMenu(false);
      return;
    }
    if (!id) {
      if (sheet) close();
      return;
    }
    if (id.startsWith('object:')) {
      const object = objects.find((o) => `object:${o.slot}` === id);
      if (sheet || !object) return;
      playTick();
      setTouched(true);
      setSaid({ text: objectWords(object), at: Date.now() });
      return;
    }
    // The "Add" card in your own empty spot.
    if (item && item[1] >= room[id].length && editable)
      navigate(`/shades/${SHELVES[id].shade}/edit`);
    else if (id === open && !item && id === 'music') toggleTrack();
    else if (id !== open || item)
      go(id, item ? Math.min(item[1], Math.max(0, room[id].length - 1)) : 0);
  };
  useEffect(() => {
    if (!said) return undefined;
    const t = window.setTimeout(() => setSaid(null), 4200);
    return () => window.clearTimeout(t);
  }, [said]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]'))
        return;
      if (e.key === 'Escape' && (sheet || menu)) {
        e.preventDefault();
        close();
      } else if (!section && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const step = e.key === 'ArrowLeft' ? -1 : 1;
        if (shelf && things.length) setIndex((i) => (i + step + things.length) % things.length);
        else if (!sheet) dio.current?.nudge(step * 12);
        else return;
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dio, sheet, section, menu, shelf, things.length, close]);
  useEffect(() => {
    if (open) sheetRef.current?.focus({ preventScroll: true });
  }, [open]);

  // ── The record player ──
  useEffect(() => audioPlayer.subscribe(setAudio), []);
  useEffect(
    () => () => {
      // Their record stops when you leave; the radio may carry on.
      if (String(audioPlayer.getState().track?.source || '').startsWith('room:'))
        audioPlayer.stop();
    },
    [],
  );
  const first = room.music[0] || null;
  const current = open === 'music' ? thing : first;
  const isTrack = (t) => Boolean(t) && trackKeyOf(audio.track) === trackKeyOf(trackOf(t, username));
  const on = isTrack(current) && ['playing', 'loading'].includes(audio.status);
  const spinning = audio.status === 'playing' && room.music.some(isTrack);
  const toggleTrack = () => {
    if (current) audioPlayer.toggle(trackOf(current, username), { needle: true });
  };
  useEffect(() => {
    if (ready) dio.current.setPlaying(spinning);
  }, [dio, ready, spinning]);

  const pickMood = (id) => {
    playTick();
    setOwnMood(id);
    if (editable) usersApi.updateMe({ roomSkin: id }).catch(() => {});
  };

  const names = shelf ? room.names[open] : [];
  const listen =
    open === 'music' && thing
      ? appleMusicUrl(thing.item) || (isTrack(thing) && audio.track?.storeUrl) || null
      : null;
  const size = username.length > 15 ? ' is-long' : '';

  return (
    <Stage
      host={host}
      mood={mood}
      ready={ready}
      flat={flat}
      sheet={sheet}
      label={`@${username}’s room`}
    >
      <header className="dio-top" inert={sheet ? true : undefined}>
        <div className="dio-who">
          <h1 className={size}>@{username}</h1>
          <p>
            {editable
              ? 'Your room'
              : [profile.pronouns, profile.localityName].filter(Boolean).join(' · ') ||
                'Their room'}
          </p>
          <div className="dio-nowplaying">
            {first && (
              <button type="button" className="dio-song" aria-pressed={on} onClick={toggleTrack}>
                {on ? (
                  <Pause size={13} aria-hidden="true" />
                ) : (
                  <Play size={13} aria-hidden="true" />
                )}
                <span>
                  {audio.status === 'unavailable' && isTrack(first)
                    ? 'No preview for this one'
                    : first.title}
                </span>
              </button>
            )}
            <AppleMusicLink source="room:" className="dio-apple" />
          </div>
        </div>
        <button
          type="button"
          className="dio-round"
          aria-label="Room menu"
          aria-expanded={menu}
          onClick={() => setMenu((v) => !v)}
        >
          <MoreHorizontal size={21} />
        </button>
        <button type="button" className="dio-round" aria-label="Close room" onClick={onClose}>
          <X size={21} />
        </button>
      </header>

      {menu && !sheet && (
        <div className="dio-menu" role="group" aria-label="Room menu">
          <div className="dio-lamps" role="group" aria-label="Lights">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-label={m.label}
                title={m.label}
                aria-pressed={mood === m.id}
                onClick={() => pickMood(m.id)}
              >
                <i className={`is-${m.id}`} aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              aria-label={lamps ? 'Lamps off' : 'Lamps on'}
              title={lamps ? 'Lamps off' : 'Lamps on'}
              onClick={() => setLamps((v) => !v)}
            >
              {lamps ? <Lightbulb size={19} /> : <LightbulbOff size={19} />}
            </button>
          </div>
          {editable && (
            <>
              <button type="button" onClick={() => onSection?.('people')}>
                <UsersRound size={18} aria-hidden="true" /> People
              </button>
              <button type="button" onClick={() => onSection?.('settings')}>
                <Settings2 size={18} aria-hidden="true" /> Settings
              </button>
            </>
          )}
          {!editable && !signedIn && (
            <button type="button" onClick={fromButton('about')}>
              <Sparkles size={18} aria-hidden="true" /> {aboutLabel}
            </button>
          )}
        </div>
      )}

      <footer className="dio-foot" ref={footRef} inert={sheet ? true : undefined}>
        {!touched && ready && <p className="dio-hint">Drag to turn. Tap anything.</p>}
        <p className="dio-said" role="status" key={said?.at}>
          {said && <span>{said.text}</span>}
        </p>
        <div className="dio-bar">
          <nav className="dio-dock" aria-label="Look closer">
            {DOCK.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={fromButton(id)}>
                <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                {label}
                {id === 'notes' && editable && waiting > 0 && (
                  <b aria-label={`${waiting} waiting`}>{waiting}</b>
                )}
              </button>
            ))}
          </nav>
          {/* The one thing to do here: share yours, greet theirs, or make your own. */}
          {editable ? (
            <button type="button" className="dio-main" onClick={fromButton('about')}>
              <Share2 size={21} strokeWidth={1.8} aria-hidden="true" /> Share
            </button>
          ) : signedIn ? (
            <button
              type="button"
              className="dio-main"
              aria-label={aboutLabel}
              onClick={fromButton('about')}
            >
              <Sparkles size={21} strokeWidth={1.8} aria-hidden="true" /> Say hi
            </button>
          ) : (
            <Link to="/build" className="dio-main">
              <Sparkles size={21} strokeWidth={1.8} aria-hidden="true" /> Make yours
            </Link>
          )}
        </div>
      </footer>

      {shelf && !section && (
        <div
          className="dio-sheet is-shelf"
          ref={sheetRef}
          tabIndex={-1}
          role="region"
          aria-label={shelf.title}
        >
          <div className="dio-sheet-top">
            <div className="dio-title" aria-live="polite">
              <h2>{thing ? thing.title : shelf.none}</h2>
              <p>
                {thing
                  ? thing.subtitle ||
                    (thing.item?.verified === false ? 'Added in their own words' : shelf.title)
                  : editable
                    ? 'This spot is waiting for your favourites.'
                    : 'Come back later.'}
              </p>
            </div>
            {open === 'music' && thing && (
              <button type="button" className="dio-play" aria-pressed={on} onClick={toggleTrack}>
                {on ? (
                  <Pause size={16} aria-hidden="true" />
                ) : (
                  <Play size={16} aria-hidden="true" />
                )}
                {on ? 'Pause' : 'Play'}
              </button>
            )}
            <button
              type="button"
              className="dio-round"
              aria-label="Back to the room"
              onClick={close}
            >
              <X size={20} />
            </button>
          </div>
          {open === 'music' && isTrack(current) && audio.status === 'unavailable' && (
            <p className="dio-small">There’s no preview for this one.</p>
          )}
          {things.length > 0 && (
            <Rail items={things} picked={index} onPick={setIndex} square={open === 'music'} />
          )}
          {(names.length > 0 || editable || listen) && (
            <div className="dio-more">
              {names.length > 0 && <p className="dio-small">Also loves {names.join(', ')}</p>}
              {listen && (
                <a href={listen} target="_blank" rel="noopener noreferrer">
                  Listen on Apple Music
                </a>
              )}
              {editable && (
                <Link to={`/shades/${shelf.shade}/edit`}>
                  <PenLine size={14} aria-hidden="true" /> {things.length ? 'Edit' : shelf.add}
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {open === 'notes' && !section && (
        <div
          className="dio-sheet is-app"
          ref={sheetRef}
          tabIndex={-1}
          role="region"
          aria-label="Notes"
        >
          <button
            type="button"
            className="dio-round is-corner"
            aria-label="Back to the room"
            onClick={close}
          >
            <X size={20} />
          </button>
          <StickyNotesSheet username={username} isSelf={editable} notesData={notes} />
        </div>
      )}
      {open === 'about' && !section && (
        <div
          className="dio-sheet is-app"
          ref={sheetRef}
          tabIndex={-1}
          role="region"
          aria-label={aboutLabel}
        >
          <button
            type="button"
            className="dio-round is-corner"
            aria-label="Back to the room"
            onClick={close}
          >
            <X size={20} />
          </button>
          {editable && (
            <RoomShare
              profile={profile}
              room={room}
              mood={mood}
              shoot={(w, h, insets) => dio.current?.snapshot(w, h, insets) || null}
            />
          )}
          {about}
        </div>
      )}
      {section && panel && (
        <div
          className="dio-sheet is-app is-tall"
          ref={sheetRef}
          role="region"
          aria-labelledby="room-section-title"
        >
          {panel}
        </div>
      )}
    </Stage>
  );
};

export default Diorama;
