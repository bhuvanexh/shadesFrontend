import { useState } from 'react';
import { BookOpen, Clapperboard, Disc3, Music2 } from 'lucide-react';
import { initials, tileBox } from './coverShape';

// A cover tile for lists, previews and the picker (Phase 12b, redone in 12c). Every item gets a
// tile, so rows always line up and look alike:
//   albums, songs  — square cover
//   films, books   — poster (2:3)
//   artists, directors, authors — round, with initials (we have no photos of people)
// With no image, or one that fails (Cover Art Archive thumbnails sometimes 404, NOTICED N90), the
// tile is a soft tint of the shade's accent (`--shade-accent`) with a small glyph for the kind.
// `slot` (default) puts the tile in a size × size box, so a list of posters lines its titles up
// with a list of squares; a strip of tiles passes slot={false} to sit them edge to edge.
// Never used on the globe, map labels or pills.
const GLYPH = { album: Disc3, song: Music2, film: Clapperboard, book: BookOpen };

const Cover = ({ url, kind, title = '', size = 40, slot = true }) => {
  const [failed, setFailed] = useState(false);
  const shown = Boolean(url) && !failed;
  const box = tileBox(kind, size);
  const Glyph = GLYPH[kind] || Music2;
  const glyph = Math.round(Math.min(box.width, box.height) * 0.42);

  const tile = (
    <span
      className={[
        'cover-tile',
        box.round ? 'cover-tile--person' : '',
        shown ? '' : 'cover-tile--fallback',
      ].join(' ')}
      style={{ width: box.width, height: box.height }}
      aria-hidden="true"
    >
      {shown ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : box.round ? (
        <span className="cover-initials" style={{ fontSize: Math.round(box.height * 0.34) }}>
          {initials(title)}
        </span>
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
