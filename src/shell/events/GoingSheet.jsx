import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../components/data-display/Avatar';

export const EMPTY_HIDE_MS = 1500;

/**
 * "Who's going" on the globe (spec §7.4): a small panel of the people who said they're in, each a
 * link to their profile. With nobody yet it says so briefly and goes away by itself.
 */
const GoingSheet = ({ people, search, onClose }) => {
  const empty = people.length === 0;
  useEffect(() => {
    if (!empty) return undefined;
    const id = window.setTimeout(onClose, EMPTY_HIDE_MS);
    return () => window.clearTimeout(id);
  }, [empty, onClose]);

  return (
    <aside className="map-sheet surf is-open map-people-sheet" aria-label="Who’s going">
      <button type="button" className="map-sheet-x" onClick={onClose} aria-label="Close">
        ×
      </button>
      <h2>Who’s going</h2>
      {empty ? (
        <p className="event-people-empty" role="status">
          Nobody yet. Be the first to make a plan.
        </p>
      ) : (
        <ul className="event-people">
          {people.map((p) => (
            <li key={p._id}>
              <Link to={{ pathname: `/u/${p.username}`, search }} onClick={onClose}>
                <Avatar avatarId={p.avatarId} username={p.username} size="sm" />
                <span>@{p.username}</span>
                {p.location?.localityName && <small>{p.location.localityName}</small>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
};

export default GoingSheet;
