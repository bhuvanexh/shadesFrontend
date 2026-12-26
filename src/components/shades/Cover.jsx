import { useState } from 'react';
import { BookOpen, Clapperboard, Disc3, Music2 } from 'lucide-react';
import { coverFor } from '../../utils/coverSize';
import { hasTile, tileBox } from './coverShape';

// A cover tile for lists, previews and the picker (Phase 12b, redone in 12c). Every work gets a
// tile, so rows line up and look alike: albums and songs square, films and books 2:3 posters.
// Artists, directors and authors get none (renders nothing): we have no photos of people.
// With no image, or one that fails (Cover Art Archive thumbnails sometimes 404, NOTICED N90), the
// tile is a soft tint of the shade's accent (`--shade-accent`) with a small glyph for the kind.
// `slot` (default) puts the tile in a size × size box, so a list of posters lines its titles up
// with a list of squares; a strip of tiles passes slot={false} to sit them edge to edge.
// Never used on the globe, map labels or pills.
const GLYPH = { album: Disc3, song: Music2, film: Clapperboard, book: BookOpen };

const Cover = ({ url, kind, size = 40, slot = true }) => {
  const [failed, setFailed] = useState(false);
  if (!hasTile(kind)) return null;
  const shown = Boolean(url) && !failed;
  const box = tileBox(kind, size);
  const Glyph = GLYPH[kind] || Music2;
  const glyph = Math.round(Math.min(box.width, box.height) * 0.42);

  const tile = (
    <span
      className={shown ? 'cover-tile' : 'cover-tile cover-tile--fallback'}
      style={{ width: box.width, height: box.height }}
      aria-hidden="true"
    >
      {shown ? (
        <img
          src={coverFor(url, box.width)}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <Glyph style={{ width: glyph, height: glyph }} strokeWidth={1.75} />
      )}
    </span>
  );
  if (!slot) return tile;
  return (
    <span className="cover-slot" style={{ width: size, height: size }} aria-hidden="true">
      {tile}
    </span>
  );
};

export default Cover;
