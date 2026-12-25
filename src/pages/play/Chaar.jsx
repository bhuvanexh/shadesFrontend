import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { MessageCircle, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { errorText, playApi, useBoard } from '../../api/play';
import { shareWords, whatsAppUrl } from '../../api/share';
import { playTapeSlap, playTick } from '../../audio/player';
import track, { EVENTS } from '../../analytics/track';
import PlayFrame from './PlayFrame';
import {
  LEVELS,
  LIVES,
  afterGuess,
  alreadyTried,
  isLost,
  isOver,
  isWon,
  loadGames,
  mistakesOf,
  newGame,
  rowsFor,
  saveGame,
  shareText,
  statsFrom,
  tileLength,
  untilLabel,
  verdictFor,
} from './chaarLogic';
import './chaar.css';

const Diya = ({ lit }) => (
  <svg viewBox="0 0 28 30" className={`ch-diya${lit ? ' is-lit' : ''}`} aria-hidden="true">
    <path className="ch-flame" d="M14 2c4 5 5 7.5 5 10a5 5 0 0 1-10 0c0-2.5 1-5 5-10Z" />
    <path className="ch-bowl" d="M2 17h24c-1 6.5-5.5 11-12 11S3 23.5 2 17Z" />
  </svg>
);

const Group = ({ group, instant }) => (
  <motion.div
    className={`ch-group is-${LEVELS[group.level].id}`}
    initial={instant ? false : { opacity: 0, scale: 0.94 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
  >
    <span className="ch-emoji" aria-hidden="true">
      {LEVELS[group.level].emoji}
    </span>
    <p>
      <strong>{group.title}</strong>
      <span>{group.words.join(', ')}</span>
    </p>
  </motion.div>
);

const useNow = (every) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(t);
  }, [every]);
  return now;
};

const Result = ({ board, game, onNew }) => {
  const now = useNow(1000);
  const stats = useMemo(
    () => statsFrom({ ...loadGames(), [board.n]: game }, board.today),
    [board, game],
  );
  const isToday = board.n === board.today;
  const url = `${window.location.origin}/chaar${isToday ? '' : `/${board.n}`}`;
  const text = shareText({ n: board.n, game, streak: isToday ? stats.streak : 0, url });
  const out = new Date(board.nextAt).getTime() <= now;

  const share = async () => {
    const how = await shareWords(text);
    if (how === 'copied') toast.success('Result copied');
    if (how !== 'cancelled') track(EVENTS.CHAAR_SHARED, { via: how });
  };

  return (
    <section className="ch-result" aria-label="Your result">
      <h2>{verdictFor(game)}</h2>
      <div className="ch-rows" aria-hidden="true">
        {rowsFor(game).map((row, i) => (
          <p key={i}>{row.map((l) => LEVELS[l].emoji).join('')}</p>
        ))}
      </div>
      <div className="pl-actions">
        <button type="button" className="pl-btn is-main is-grow" onClick={share}>
          <Share2 size={17} aria-hidden="true" /> Share result
        </button>
        <a
          className="pl-btn"
          href={whatsAppUrl(text)}
          target="_blank"
          rel="noreferrer"
          onClick={() => track(EVENTS.CHAAR_SHARED, { via: 'whatsapp' })}
        >
          <MessageCircle size={17} aria-hidden="true" /> WhatsApp
        </a>
      </div>
      <dl className="ch-stats">
        <div>
          <dt>Played</dt>
          <dd>{stats.played}</dd>
        </div>
        <div>
          <dt>Streak</dt>
          <dd>{stats.streak}</dd>
        </div>
        <div>
          <dt>Best</dt>
          <dd>{stats.best}</dd>
        </div>
      </dl>
      {out ? (
        <button type="button" className="pl-btn" onClick={onNew}>
          A new board is out
        </button>
      ) : (
        <p className="ch-next">Next board in {untilLabel(board.nextAt, now)}</p>
      )}
      <Earlier today={board.today} current={board.n} />
    </section>
  );
};

const Earlier = ({ today, current }) => {
  const games = loadGames();
  const list = Array.from({ length: Math.min(today, 30) }, (_, i) => today - i).filter(
    (n) => n !== current,
  );
  if (!list.length) return null;
  return (
    <nav className="ch-earlier" aria-label="Other boards">
      <h3>Missed one?</h3>
      <div>
        {list.map((n) => (
          <Link
            key={n}
            to={n === today ? '/chaar' : `/chaar/${n}`}
            data-done={isOver(games[n]) || undefined}
          >
            {n === today ? 'Today' : `#${n}`}
          </Link>
        ))}
      </div>
    </nav>
  );
};

const Board = ({ board, onNew }) => {
  const reduced = useReducedMotion();
  const [game, setGame] = useState(() => loadGames()[board.n] || newGame(board.n === board.today));
  const [order, setOrder] = useState(board.tiles);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState('');
  const [shake, setShake] = useState(false);
  const resumed = useRef(game.groups.length);
  const over = isOver(game);
  const solved = useMemo(() => new Set(game.groups.flatMap((g) => g.words)), [game.groups]);
  const left = order.filter((w) => !solved.has(w));

  const commit = (next) => {
    setGame(next);
    saveGame(board.n, next);
  };

  const submit = async (words) => {
    if (busy || words.length !== 4) return;
    if (alreadyTried(game, words)) {
      setSay('You already tried that');
      return;
    }
    setBusy(true);
    setSay('');
    try {
      const graded = await playApi.guess(board.n, words);
      let next = afterGuess(game, words, graded);
      if (graded.result === 'right') {
        playTapeSlap();
        setPicked([]);
        setSay(`${graded.group.title}!`);
      } else {
        playTick();
        setSay(graded.result === 'close' ? 'Ek galat hai. One away!' : 'Nope');
        if (!reduced) {
          setShake(true);
          window.setTimeout(() => setShake(false), 450);
        }
        if (isLost(next)) next = { ...next, answers: (await playApi.answers(board.n)).groups };
      }
      commit(next);
      if (isOver(next))
        track(EVENTS.CHAAR_FINISHED, { won: isWon(next), day: next.onDay ? 'today' : 'earlier' });
    } catch (err) {
      setSay(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  // The last four have nowhere else to go.
  const last = !over && game.groups.length === 3 ? left.join('|') : '';
  useEffect(() => {
    if (!last) return undefined;
    const t = window.setTimeout(() => submit(last.split('|')), reduced ? 0 : 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when three groups are found
  }, [last]);
  // Lost on the last guess but the answers didn't arrive (a dropped connection): ask again.
  const missing = isLost(game) && !game.answers;
  useEffect(() => {
    if (!missing) return;
    playApi
      .answers(board.n)
      .then(({ groups }) => commit({ ...game, answers: groups }))
      .catch(() => setSay('The answers didn’t load. Reload to see them.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per lost game
  }, [missing]);

  const toggle = (word) => {
    playTick();
    setSay('');
    setPicked((p) =>
      p.includes(word) ? p.filter((w) => w !== word) : p.length < 4 ? [...p, word] : p,
    );
  };
  const shuffle = () => {
    playTick();
    setOrder((o) => {
      const next = [...o];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const rest = (game.answers || []).filter((g) => !game.groups.some((s) => s.level === g.level));
  const lives = LIVES - mistakesOf(game);

  return (
    <>
      <div className="ch-board" data-over={over || undefined}>
        {game.groups.map((g, i) => (
          <Group key={g.level} group={g} instant={reduced || i < resumed.current} />
        ))}
        {over ? (
          rest.map((g) => <Group key={g.level} group={g} instant={reduced} />)
        ) : (
          <div className={`ch-tiles${shake ? ' is-shaking' : ''}`} role="group" aria-label="Tiles">
            {left.map((word) => (
              <motion.button
                key={word}
                type="button"
                layout={reduced ? false : 'position'}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="ch-tile"
                aria-pressed={picked.includes(word)}
                disabled={busy}
                style={{ '--len': tileLength(word) }}
                onClick={() => toggle(word)}
              >
                <span>{word}</span>
              </motion.button>
            ))}
          </div>
        )}
      </div>
      {over ? (
        !missing && <Result board={board} game={game} onNew={onNew} />
      ) : (
        <div className="ch-controls">
          <p className="ch-say" role="status">
            {say}
          </p>
          <p className="ch-lives" aria-label={`${lives} of ${LIVES} mistakes left`}>
            {Array.from({ length: LIVES }, (_, i) => (
              <Diya key={i} lit={i < lives} />
            ))}
          </p>
          <div className="pl-actions">
            <button type="button" className="pl-btn is-grow" onClick={shuffle}>
              Shuffle
            </button>
            <button
              type="button"
              className="pl-btn is-grow"
              disabled={!picked.length || busy}
              onClick={() => setPicked([])}
            >
              Clear
            </button>
            <button
              type="button"
              className="pl-btn is-main is-grow"
              disabled={picked.length !== 4 || busy}
              onClick={() => submit(picked)}
            >
              Check
            </button>
          </div>
        </div>
      )}
      {over && (
        <aside className="pl-next">
          <div>
            <h2>What does your taste look like?</h2>
            <p>Three picks and it becomes a room you can walk around.</p>
          </div>
          <Link to="/build" className="pl-btn">
            Make my room
          </Link>
        </aside>
      )}
    </>
  );
};

/** Chaar, the daily puzzle (/chaar, /chaar/:n for earlier days). */
const Chaar = () => {
  const { n } = useParams();
  const wanted = /^\d{1,6}$/.test(n || '') ? Number(n) : null;
  const { data: board, isError, error, refetch } = useBoard(wanted);
  const opened = Boolean(board);
  useEffect(() => {
    if (opened) track(EVENTS.CHAAR_OPENED);
  }, [opened]);
  const day =
    board &&
    new Date(`${board.date}T12:00:00Z`).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });

  return (
    <PlayFrame label="Chaar, the daily puzzle">
      <div className="ch-head">
        <h1 className="pl-title">
          Chaar <span lang="hi">चार</span>
        </h1>
        {board && (
          <p className="ch-day">
            #{board.n}, {day}
          </p>
        )}
        <p className="pl-sub">
          Sixteen tiles, four hidden groups of four. Find what goes together before the diyas go
          out.
        </p>
      </div>
      {isError && (
        <div className="pl-wait">
          <p>{errorText(error, 'The board didn’t load.')}</p>
          <button type="button" className="pl-btn" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      )}
      {!board && !isError && (
        <p className="pl-wait" role="status">
          Laying out the tiles…
        </p>
      )}
      {board && <Board key={board.n} board={board} onNew={() => refetch()} />}
    </PlayFrame>
  );
};

export default Chaar;
