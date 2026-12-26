import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Check, Pause, Search, X } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import useBackToGlobe from '../../shell/backToGlobe';
import { useStartSession } from '../../api/auth';
import { useSaveShade } from '../../api/shades';
import AppleMusicLink from '../../audio/AppleMusicLink';
import { audioPlayer, playTapeSlap, playTick } from '../../audio/player';
import Avatar from '../../components/data-display/Avatar';
import Credits from '../../components/shades/Credits';
import useItemSearch from '../../shades/useItemSearch';
import { coverFor } from '../../utils/coverSize';
import { MOODS, stock } from '../room/diorama/contents';
import Stage from '../room/diorama/Stage';
import useDiorama from '../room/diorama/useDiorama';
import {
  STARTER_DECKS,
  buildPreviewProfile,
  isPicked,
  readSavedCrate,
  toggleCratePick,
  writeSavedCrate,
} from './starterCrate';
import saveRoom from './saveRoom';
import './builder.css';

const TABS = [
  { id: 'music', kind: 'song', label: 'Songs', view: 'music', one: 'song' },
  { id: 'film', kind: 'film', label: 'Films', view: 'films', one: 'film' },
  { id: 'books', kind: 'book', label: 'Books', view: 'books', one: 'book' },
];
const FACES = ['av01', 'av03', 'av05', 'av08', 'av11', 'av14', 'av17', 'av21'];
const HANDLE = /^[a-z0-9_.]{3,20}$/;

/** A cover to tap. In the room already: lit and ticked. */
const Pick = ({ item, square, on, onTap }) => {
  const [broken, setBroken] = useState(false);
  return (
    <button type="button" className="bd-pick" aria-pressed={on} onClick={onTap}>
      <span className={`bd-art${square ? ' is-square' : ''}`}>
        {item.thumbUrl && !broken ? (
          <img
            src={coverFor(item.thumbUrl, 140)}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
          />
        ) : (
          <b>{item.title}</b>
        )}
        {on && <Check size={15} strokeWidth={3} aria-hidden="true" />}
      </span>
      <strong>{item.title}</strong>
    </button>
  );
};

const progress = (n) =>
  ['Tap three things. They move in.', 'Two more, and it’s a room.', 'One more, and it’s a room.'][
    n
  ] || 'That’s a room. Add more, or keep it.';

/**
 * Make a room (/build, spec §8.1). The room is on screen from the first moment; every pick goes up on
 * its wall as it is tapped, then you name it and watch the sign change. No account until the end, and
 * then only a name.
 */
const Builder = () => {
  const navigate = useNavigate();
  const leave = useBackToGlobe();
  const { isAuthenticated, user } = useAuth();
  const startSession = useStartSession();
  const saveShade = useSaveShade();

  const [tab, setTab] = useState('music');
  const [picks, setPicks] = useState(readSavedCrate);
  const [query, setQuery] = useState('');
  const [look, setLook] = useState('room'); // which wall the camera is at
  const [mood, setMood] = useState('night');
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [face, setFace] = useState(FACES[1]);
  const [adult, setAdult] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  const [audio, setAudio] = useState(() => audioPlayer.getState());

  useEffect(() => writeSavedCrate(picks), [picks]);
  useEffect(() => audioPlayer.subscribe(setAudio), []);
  // The previews belong to this page.
  useEffect(() => () => audioPlayer.stop(), []);

  const at = TABS.find((t) => t.id === tab);
  const search = useItemSearch(at.kind, query);
  const found = search.options.filter((o) => !o.addAsText).slice(0, 12);
  const shelf = search.searching ? found : STARTER_DECKS[tab];

  // ── the room ──
  const profile = useMemo(() => buildPreviewProfile(picks), [picks]);
  const contents = useMemo(() => {
    const room = stock(profile, null);
    return {
      films: room.films,
      books: room.books,
      music: room.music,
      notes: [],
      notesEmpty: 'Notes from visitors go here',
      screen: { small: 'Plans', big: 'Nothing planned yet', foot: '' },
      stubs: 0,
      editable: false,
    };
  }, [profile]);
  const host = useRef(null);
  const sheet = useRef(null);
  const playing = audio.status === 'playing' || audio.status === 'loading';
  const { dio, ready, flat } = useDiorama({
    host,
    profile,
    sign: user?.username ? `@${user.username}` : name ? `@${name}` : 'your name',
    contents,
    mood,
    view: naming ? 'room' : look,
    boxes: [sheet],
    layout: String(naming),
    insets: (wide) => {
      const box = sheet.current;
      return wide
        ? { top: 40, bottom: 40, right: (box?.offsetWidth || 0) + 40 }
        : { top: 96, bottom: (box?.offsetHeight || 0) + 4 };
    },
    onTap: (id) => {
      const wall = TABS.find((t) => t.view === id);
      if (wall && !naming) open(wall);
      else if (!id) setLook('room');
    },
  });
  useEffect(() => {
    if (ready) dio.current.setPlaying(audio.status === 'playing');
  }, [dio, ready, audio.status]);

  const open = (wall) => {
    playTick();
    setTab(wall.id);
    setQuery('');
    setLook(wall.view);
  };
  const tap = (raw) => {
    const res = toggleCratePick(picks, { ...raw, kind: at.kind });
    if (res.status === 'shade_full') {
      toast('Five is the most for now. Tap one to take it down.');
      return;
    }
    playTapeSlap();
    setPicks(res.picks);
    setLook(at.view);
    setQuery('');
    if (res.status === 'removed') audioPlayer.stop();
    else if (at.kind === 'song') audioPlayer.play({ ...raw, source: 'build' });
  };

  // ── keeping it ──
  const keep = async (e) => {
    e?.preventDefault();
    const username = name.toLowerCase();
    if (!isAuthenticated && !HANDLE.test(username)) {
      setProblem('3 to 20 letters, numbers, dots or underscores.');
      return;
    }
    setSaving(true);
    setProblem('');
    try {
      const { full } = await saveRoom({
        picks,
        mood,
        guest: isAuthenticated ? null : { username, avatarId: face, ageConfirmed: adult },
        startSession,
        saveShade: saveShade.mutateAsync,
      });
      writeSavedCrate([]);
      toast.success(full ? 'Saved. Some lists were already full.' : 'Your room is up');
      navigate('/room', { replace: true });
    } catch (err) {
      setProblem(err?.response?.data?.message || err?.message || 'That didn’t save. Try again.');
      setSaving(false);
    }
  };

  const nextMood = MOODS[(MOODS.findIndex((m) => m.id === mood) + 1) % MOODS.length];

  return (
    <Stage host={host} mood={mood} ready={ready} flat={flat} label="Make your room" className="bd">
      <header className="dio-top">
        <div className="dio-who">
          <h1>{naming ? 'Name it' : 'What do you love?'}</h1>
          <p role="status">{naming ? 'Type, and watch the wall.' : progress(picks.length)}</p>
          <div className="dio-nowplaying">
            {playing && (
              <button type="button" className="dio-song" onClick={() => audioPlayer.stop()}>
                <Pause size={13} aria-hidden="true" />
                <span>{audio.track?.title}</span>
              </button>
            )}
            <AppleMusicLink source="build" className="dio-apple" />
          </div>
        </div>
        <button
          type="button"
          className="dio-round"
          aria-label={`Change the light to ${nextMood.label}`}
          title={nextMood.label}
          onClick={() => {
            playTick();
            setMood(nextMood.id);
          }}
        >
          <i className={`bd-light is-${nextMood.id}`} aria-hidden="true" />
        </button>
        <button type="button" className="dio-round" aria-label="Close" onClick={leave}>
          <X size={21} />
        </button>
      </header>

      {!naming && (
        <div className="bd-sheet" ref={sheet}>
          <div className="bd-tabs" role="group" aria-label="What to add">
            {TABS.map((t) => {
              const n = picks.filter((p) => p.shade === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={tab === t.id}
                  onClick={() => open(t)}
                >
                  {t.label}
                  {n > 0 && <b aria-label={`${n} picked`}>{n}</b>}
                </button>
              );
            })}
          </div>
          <label className="bd-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="text"
              value={query}
              maxLength={80}
              placeholder={`Search any ${at.one}`}
              aria-label={`Search any ${at.one}`}
              enterKeyHint="search"
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) {
                  e.stopPropagation();
                  setQuery('');
                }
              }}
            />
            {query && (
              <button type="button" aria-label="Clear" onClick={() => setQuery('')}>
                <X size={16} />
              </button>
            )}
          </label>
          <div className="bd-grid" key={`${tab}${search.searching}`}>
            {shelf.map((item) => (
              <Pick
                key={item.id || `${item.provider}:${item.providerId}`}
                item={item}
                square={tab === 'music'}
                on={isPicked(picks, tab, item)}
                onTap={() => tap(item)}
              />
            ))}
            {search.searching && !found.length && !search.settled && (
              <p className="bd-note" role="status">
                Looking…
              </p>
            )}
            {search.searching && search.settled && (
              <p className="bd-note">
                {found.length ? 'Not here?' : 'Nothing by that name.'}{' '}
                <button type="button" onClick={() => tap({ title: search.typed, subtitle: '' })}>
                  Add “{search.typed}” as typed
                </button>
              </p>
            )}
            {tab === 'music' ? (
              <p className="bd-credit">Covers and previews from Apple Music.</p>
            ) : (
              <Credits className="bd-credit" provider={tab === 'film' ? 'tmdb' : 'openlibrary'} />
            )}
          </div>
          <footer className="bd-foot">
            <span className="bd-pips" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <i key={i} data-on={picks.length > i || undefined} />
              ))}
            </span>
            <button
              type="button"
              className="bd-go"
              disabled={!picks.length || saving}
              onClick={() => {
                if (isAuthenticated) keep();
                else {
                  playTick();
                  setNaming(true);
                }
              }}
            >
              {saving ? 'Saving…' : 'Keep this room'}
            </button>
          </footer>
          {problem && (
            <p className="bd-problem" role="alert">
              {problem}
            </p>
          )}
        </div>
      )}

      {naming && (
        <form className="bd-sheet is-name" ref={sheet} onSubmit={keep}>
          <label className="bd-name">
            <span aria-hidden="true">@</span>
            <input
              autoFocus
              value={name}
              maxLength={20}
              placeholder="yourname"
              aria-label="Your name on Shades"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="done"
              onChange={(e) => {
                setName(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''));
                setProblem('');
              }}
            />
          </label>
          {problem && (
            <p className="bd-problem" role="alert">
              {problem}
            </p>
          )}
          <div className="bd-faces" role="group" aria-label="Your picture">
            {FACES.map((id, i) => (
              <button
                key={id}
                type="button"
                aria-label={`Picture ${i + 1}`}
                aria-pressed={face === id}
                onClick={() => {
                  playTick();
                  setFace(id);
                }}
              >
                <Avatar avatarId={id} size="md" />
              </button>
            ))}
          </div>
          <label className="bd-adult">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            I’m 18 or older
          </label>
          <footer className="bd-foot">
            <button
              type="button"
              className="dio-round"
              aria-label="Back to picking"
              onClick={() => setNaming(false)}
            >
              <ArrowLeft size={19} />
            </button>
            <button type="submit" className="bd-go" disabled={saving || name.length < 3 || !adult}>
              {saving ? 'Moving in…' : 'Keep my room'}
            </button>
          </footer>
          <p className="bd-small">
            No email, no password. It lives on this phone until you link Google. Been here before?{' '}
            <Link to="/login">Sign in</Link>
          </p>
        </form>
      )}
    </Stage>
  );
};

export default Builder;
