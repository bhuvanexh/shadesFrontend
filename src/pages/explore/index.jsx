import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useRewindYears } from '../../api/rewind';
import useBaseUnread from '../../shell/useBaseUnread';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

/** What isn’t on the globe itself, as a short list of lit signs (spec §7.1). */
const Explore = () => {
  const { search } = useLocation();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const { data: rewind } = useRewindYears();
  const base = useBaseUnread();

  const signs = [
    // Signed in, your room is the button with your face on it.
    !signedIn && {
      to: '/build',
      name: 'Your room',
      line: 'Three favourites in, a room comes out',
      tone: 'var(--noir-live)',
    },
    {
      to: { pathname: '/roulette', search },
      name: 'Fix my weekend',
      line: 'Three plans. The group votes',
      tone: 'var(--noir-events)',
    },
    rewind?.years?.some((y) => y.count > 0) && {
      to: '/rewind?from=topbar',
      name: 'Rewind',
      line: 'India, year by year',
      tone: '#a78bff',
    },
    {
      to: '/sky',
      name: 'Shooting stars',
      line: 'Catch a stranger’s words over Delhi',
      tone: 'var(--noir-people)',
    },
    {
      to: '/stats',
      name: 'Top picks',
      line: 'What the city plays, watches and reads',
      tone: 'var(--noir-live)',
    },
    base.enabled && {
      to: { pathname: '/base', search },
      name: 'Public room',
      line: base.unread ? 'New messages in /b/' : '/b/, one chat for everyone',
      tone: '#7ce0a3',
    },
  ].filter(Boolean);

  return (
    <div className="panel-page">
      <PanelHead {...VOICE.explore} />
      <ul className="tubes is-loud mt-5">
        {signs.map(({ to, name, line, tone }, i) => (
          <li key={name} style={{ '--i': i }}>
            <Link to={to} className="tube" style={{ '--tube': tone }}>
              <strong>{name}</strong>
              <span>{line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Explore;
