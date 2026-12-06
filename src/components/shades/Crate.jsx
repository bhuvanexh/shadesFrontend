import Cover from './Cover';
import { hasTile } from './coverShape';

/**
 * The "crate" (Phase 38): a list's picks at a glance, above the ranked rows in the shade editor —
 * a shelf of covers for albums, songs, films and books, or name chips for artists, directors and
 * authors (we have no pictures of people). Purely visual; the ranked list below is what you edit,
 * so the crate is hidden from screen readers.
 */
const Crate = ({ entries, kind }) => {
  if (!entries?.length) return null;
  if (hasTile(kind)) {
    return (
      <div className="crate" aria-hidden="true">
        {entries.map((e, i) => (
          <span key={e.key} className="crate-tile">
            <Cover url={e.item.thumbUrl} kind={e.item.kind || kind} size={68} slot={false} />
            <span className="crate-rank">{i + 1}</span>
          </span>
        ))}
      </div>
    );
  }
  return (
    <div className="crate crate--names" aria-hidden="true">
      {entries.map((e, i) => (
        <span key={e.key} className="crate-chip">
          <span className="crate-rank">{i + 1}</span>
          {e.item.title}
        </span>
      ))}
    </div>
  );
};

export default Crate;
