import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  BookOpen,
  Clapperboard,
  Disc3,
  Lightbulb,
  LightbulbOff,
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
import { chooseObjects, objectWords, paletteFor } from './roomTaste';
import RoomShare from './RoomShare';
import './diorama.css';

// The room (Phase 54, spec §8): a person's whole profile as one lit 3D room. This is the page around
// it: the name, the dock, the sheets. The room itself is engine.js, loaded only here (Three.js).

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
const stillMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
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
  previewMode = false,
  mood: forcedMood = null,
  onMood = null,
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
    enabled: Boolean(signedIn && !previewMode && username),
  });
  const { data: notes } = useRoomNotes(previewMode ? null : username);
  const navigate = useNavigate();
  const room = useMemo(() => stock(profile, plans), [profile, plans]);

  const host = useRef(null);
  const dio = useRef(null);
  const sheetRef = useRef(null);
  const footRef = useRef(null);
  const opener = useRef(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false); // no WebGL: the lists still work, on a plain backdrop
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(null); // 'music' | 'films' | 'books' | 'notes' | 'about'
  const [index, setIndex] = useState(0);
  const [lamps, setLamps] = useState(true);
  const [lights, setLights] = useState(false);
  const [ownMood, setOwnMood] = useState(null);
  const [audio, setAudio] = useState(() => audioPlayer.getState());

  const [said, setSaid] = useState(null); // why an object is here, for a few seconds

  const mood = moodOf(forcedMood || ownMood || profile.roomSkin);
  // What their taste brings (Phase 55). They are part of the furniture, so new ones rebuild the room.
  const objects = useMemo(() => chooseObjects(profile), [profile]);
  const built = JSON.stringify(objects.map(({ id, slot }) => ({ id, slot })));
  const palette = paletteFor(objects);
  const sheet = section || open;
  const view = section ? SECTION_VIEW[section] : SHELVES[open] || open === 'notes' ? open : 'room';
  const shelf = SHELVES[open];
  const things = shelf ? room[open] : [];
  const thing = things[index] || null;
  const waiting = notes?.pending?.length || 0;

  // ── The room: one engine for the life of the page ──
  const onTap = useRef(null);
  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    // The room covers the globe: its animations rest and it isn't drawn (see diorama.css).
    root.setAttribute('data-map-covered', '');
    const fonts = Promise.race([
      Promise.all(['700 40px Rajdhani', '500 20px Inter'].map((f) => document.fonts?.load(f))),
      new Promise((done) => setTimeout(done, 1200)),
    ]).catch(() => {});
    Promise.all([import('./engine'), fonts])
      .then(([{ default: createDiorama }]) => {
        if (gone) return;
        dio.current = createDiorama(host.current, {
          still: stillMotion(),
          lowEnd: root.dataset.lowend === 'true',
          objects: JSON.parse(built),
          palette,
          onTap: (id, item) => onTap.current?.(id, item),
          onFirstTouch: () => setTouched(true),
        });
        if (import.meta.env.DEV) window.__dio = dio.current;
        setReady(true);
      })
      .catch(() => !gone && setFlat(true));
    return () => {
      gone = true;
      root.removeAttribute('data-map-covered');
      dio.current?.dispose();
      dio.current = null;
      setReady(false);
    };
  }, [built, palette]);

  const pinned = notes?.approved;
  const contents = useMemo(
    () => ({
      name: `@${username}`,
      films: room.films,
      books: room.books,
      music: room.music,
      notes: (pinned || []).slice(0, SLOTS.notes),
      notesEmpty: editable ? 'Notes from visitors go here' : 'Leave the first note',
      screen: screenText(room, { signedIn: signedIn || previewMode, editable }),
      stubs: plans?.visible ? plans.past?.length || 0 : 0,
      editable: editable && !previewMode,
    }),
    [username, room, pinned, editable, signedIn, previewMode, plans],
  );
  useEffect(() => {
    if (!ready) return;
    dio.current.setMood(mood);
  }, [ready, mood]);
  useEffect(() => {
    if (!ready) return;
    dio.current.setContents(contents);
    dio.current.show();
  }, [ready, contents]);
  useEffect(() => {
    if (ready) dio.current.setLamps(lamps);
  }, [ready, lamps]);

  // The free part of the screen: above the dock, or beside / above an open sheet.
  useLayoutEffect(() => {
    if (!ready) return undefined;
    const tell = () => {
      const wide = window.innerWidth >= 800;
      const box = sheetRef.current;
      dio.current?.setView(
        view,
        box
          ? wide
            ? { top: 30, bottom: 30, right: box.offsetWidth + 40 }
            : { top: section ? 20 : 70, bottom: box.offsetHeight + 8 }
          : { top: wide ? 76 : 104, bottom: (footRef.current?.offsetHeight || 0) + 22 },
      );
    };
    tell();
    const watch = new ResizeObserver(tell);
    if (sheetRef.current) watch.observe(sheetRef.current);
    if (footRef.current) watch.observe(footRef.current);
    return () => watch.disconnect();
  }, [ready, view, sheet, section]);
  useEffect(() => {
    if (ready) dio.current.pick(shelf && things.length ? open : null, index);
  }, [ready, shelf, open, index, things.length]);

  // ── Moving about ──
  const close = useCallback(() => {
    if (section) onSection?.('');
    setOpen(null);
    setLights(false);
    opener.current?.focus?.({ preventScroll: true });
  }, [section, onSection]);
  const go = useCallback(
    (id, i = 0) => {
      setTouched(true);
      setLights(false);
      if (id === 'plans') {
        if (previewMode) return;
        setOpen(null);
        onSection?.('plans');
        return;
      }
      if (section) onSection?.('');
      setIndex(i);
      setOpen(id);
    },
    [section, onSection, previewMode],
  );
  const fromButton = (id) => (e) => {
    opener.current = e.currentTarget;
    go(id);
  };
  onTap.current = (id, item) => {
    if (lights) {
      setLights(false);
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
    if (previewMode && (id === 'plans' || id === 'notes')) return;
    // The "Add" card in your own empty spot.
    if (item && item[1] >= room[id].length && editable && !previewMode)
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
      if (e.key === 'Escape' && (sheet || lights)) {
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
  }, [sheet, section, lights, shelf, things.length, close]);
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
  }, [ready, spinning]);

  const pickMood = (id) => {
    playTick();
    setOwnMood(id);
    onMood?.(id);
    if (editable && !previewMode) usersApi.updateMe({ roomSkin: id }).catch(() => {});
  };

  const names = shelf ? room.names[open] : [];
  const listen =
    open === 'music' && thing
      ? appleMusicUrl(thing.item) || (isTrack(thing) && audio.track?.storeUrl) || null
      : null;
  const dock = previewMode ? DOCK.slice(0, 3) : DOCK;
  const size = username.length > 15 ? ' is-long' : '';

  return (
    <section
      className={`dio${previewMode ? ' is-preview' : ''}`}
      data-mood={mood}
      data-ready={ready || flat || undefined}
      data-sheet={sheet || undefined}
      aria-label={`@${username}’s room`}
    >
      <div className="dio-sky" aria-hidden="true">
        <i data-on={mood === 'night'} className="is-night" />
        <i data-on={mood === 'gold'} className="is-gold" />
        <i data-on={mood === 'rain'} className="is-rain" />
      </div>
      <div className="dio-host" ref={host} />
      {!ready && !flat && (
        <p className="dio-wait" role="status">
          Opening the door
        </p>
      )}

      <header className="dio-top" inert={sheet ? true : undefined}>
        <div className="dio-who">
          <h1 className={size}>@{username}</h1>
          <p>
            {previewMode
              ? 'Your room, almost'
              : editable
                ? 'Your room'
                : [profile.pronouns, profile.localityName].filter(Boolean).join(' · ') ||
                  'Their room'}
          </p>
          {first && (
            <button type="button" className="dio-song" aria-pressed={on} onClick={toggleTrack}>
              {on ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
              <span>
                {audio.status === 'unavailable' && isTrack(first)
                  ? 'No preview for this one'
                  : first.title}
              </span>
            </button>
          )}
          <AppleMusicLink source="room:" className="dio-apple" />
        </div>
        <button
          type="button"
          className="dio-round"
          aria-label="Lights"
          aria-expanded={lights}
          onClick={() => setLights((v) => !v)}
        >
          {lamps ? <Lightbulb size={20} /> : <LightbulbOff size={20} />}
        </button>
        {!previewMode && (
          <button type="button" className="dio-round" aria-label="Close room" onClick={onClose}>
            <X size={21} />
          </button>
        )}
      </header>

      {lights && !sheet && (
        <div className="dio-lights" role="group" aria-label="Lights">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mood === m.id}
              onClick={() => pickMood(m.id)}
            >
              <i className={`is-${m.id}`} aria-hidden="true" />
              {m.label}
            </button>
          ))}
          <button type="button" aria-pressed={lamps} onClick={() => setLamps((v) => !v)}>
            {lamps ? <LightbulbOff size={16} /> : <Lightbulb size={16} />}
            {lamps ? 'Lamps off' : 'Lamps on'}
          </button>
        </div>
      )}

      <footer className="dio-foot" ref={footRef} inert={sheet ? true : undefined}>
        {!touched && ready && <p className="dio-hint">Drag to turn. Tap anything.</p>}
        <p className="dio-said" role="status" key={said?.at}>
          {said && <span>{said.text}</span>}
        </p>
        {!previewMode && (
          <div className="dio-actions">
            {editable ? (
              <>
                <button type="button" className="is-main" onClick={fromButton('about')}>
                  <Share2 size={16} aria-hidden="true" /> Share
                </button>
                <button type="button" onClick={() => onSection?.('people')}>
                  <UsersRound size={16} aria-hidden="true" /> People
                </button>
                <button type="button" onClick={() => onSection?.('settings')}>
                  <Settings2 size={16} aria-hidden="true" /> Settings
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="is-main"
                  aria-label={aboutLabel}
                  onClick={fromButton('about')}
                >
                  <Sparkles size={16} aria-hidden="true" /> Say hi
                </button>
                <button type="button" onClick={fromButton('notes')}>
                  <StickyNote size={16} aria-hidden="true" /> Leave a note
                </button>
                {!signedIn && <Link to="/build">Make yours</Link>}
              </>
            )}
          </div>
        )}
        <nav className="dio-dock" aria-label="Look closer" data-count={dock.length}>
          {dock.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={fromButton(id)}>
              <Icon size={21} strokeWidth={1.9} aria-hidden="true" />
              {label}
              {id === 'notes' && editable && waiting > 0 && (
                <b aria-label={`${waiting} waiting`}>{waiting}</b>
              )}
            </button>
          ))}
        </nav>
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
              {editable && !previewMode && (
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
    </section>
  );
};

export default Diorama;
