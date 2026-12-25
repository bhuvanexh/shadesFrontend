import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BarChart3, ChevronRight, MessagesSquare, Rewind, Sparkles } from 'lucide-react';
import { useBoard } from '../../api/play';
import { useRewindYears } from '../../api/rewind';
import useBaseUnread from '../../shell/useBaseUnread';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';
import { LEVELS, isOver, isWon, loadGames, mistakesOf, statsFrom } from '../play/chaarLogic';
import './explore.css';

// Sixteen little tiles: the four colours of the game, one row at a time.
const MiniBoard = ({ solved }) => (
  <span className="xp-board" aria-hidden="true">
    {LEVELS.map((level, row) =>
      [0, 1, 2, 3].map((i) => (
        <i key={`${level.id}${i}`} className={row < solved ? `is-${level.id}` : undefined} />
      )),
    )}
  </span>
);

const chaarLine = (board, games) => {
  if (!board) return '16\u00a0words, 4\u00a0hidden groups. One board a day.';
  const game = games[board.n];
  if (!game?.guesses.length)
    return 'Today’s board is waiting. 16\u00a0words, 4\u00a0hidden groups.';
  if (!isOver(game)) return `Half done. ${game.groups.length} of 4 groups found.`;
  if (!isWon(game)) return 'Today’s board won. A new one lands at midnight.';
  const { streak } = statsFrom(games, board.today);
  const slips = mistakesOf(game);
  const how = slips ? `Solved with ${slips} ${slips === 1 ? 'slip' : 'slips'}.` : 'Full marks.';
  return streak > 1 ? `${how} ${streak} days in a row.` : `${how} A new one lands at midnight.`;
};

const Row = ({ to, icon: Icon, title, line, tone, fresh = false }) => (
  <li>
    <Link to={to} className="xp-row" style={{ '--xp-tone': tone }}>
      <span className="xp-row-icon" aria-hidden="true">
        <Icon size={19} />
      </span>
      <span className="xp-row-text">
        <strong>
          {title}
          {fresh && <span className="xp-new">new messages</span>}
        </strong>
        <span>{line}</span>
      </span>
      <ChevronRight size={17} aria-hidden="true" className="xp-row-go" />
    </Link>
  </li>
);

/** Everything there is to do, in one place (Phase 55, spec §7.1). */
const Explore = () => {
  const { search } = useLocation();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const { data: board } = useBoard();
  const { data: rewind } = useRewindYears();
  const base = useBaseUnread();
  const games = loadGames();
  const today = board && games[board.n];
  const rewindReady = Boolean(rewind?.years?.some((y) => y.count > 0));

  return (
    <div className="xp">
      <PanelHead
        kana={VOICE.explore.kana}
        kicker={VOICE.explore.kicker}
        title={VOICE.explore.title}
        accent={VOICE.explore.accent}
      />
      <div className="xp-grid">
        <Link to="/chaar" className="xp-card is-chaar">
          <span className="xp-text">
            <strong>Chaar</strong>
            <span>{chaarLine(board, games)}</span>
          </span>
          <MiniBoard solved={today ? today.groups.length : 0} />
        </Link>
        <Link to={signedIn ? '/room' : '/build'} className="xp-card is-room">
          <img src="/intro/room.webp" alt="" loading="lazy" decoding="async" />
          <span className="xp-text">
            <strong>{signedIn ? 'Your room' : 'Make your room'}</strong>
            <span>
              {signedIn ? 'See it, change it, share it.' : 'Pick a few favourites. They move in.'}
            </span>
          </span>
        </Link>
        <Link to="/quiz" className="xp-card is-quiz">
          <span className="xp-duel" aria-hidden="true">
            <i>chai</i>
            <i>coffee</i>
          </span>
          <span className="xp-text">
            <strong>Quiz your friends</strong>
            <span>Who knows you best?</span>
          </span>
        </Link>
        <Link to="/roulette" className="xp-card is-weekend">
          <span className="xp-tickets" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="xp-text">
            <strong>Fix my weekend</strong>
            <span>Three plans, dealt. Let the group vote.</span>
          </span>
        </Link>
      </div>
      <ul className="xp-list">
        <Row
          to="/sky"
          icon={Sparkles}
          title="Shooting stars"
          line="Catch one over Delhi, send one back"
          tone="#8fdcf0"
        />
        {rewindReady && (
          <Row
            to="/rewind?from=topbar"
            icon={Rewind}
            title="Rewind"
            line="India, year by year"
            tone="#ffb547"
          />
        )}
        <Row
          to="/stats"
          icon={BarChart3}
          title="Delhi’s top picks"
          line="What the city listens to, watches and reads"
          tone="#ff8dbf"
        />
        {base.enabled && (
          <Row
            to={{ pathname: '/base', search }}
            icon={MessagesSquare}
            title="/b/"
            line="The one public room"
            tone="#a5dd8b"
            fresh={base.unread}
          />
        )}
      </ul>
    </div>
  );
};

export default Explore;
