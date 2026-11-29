import { useState } from 'react';

// A cover tile for lists and previews (Phase 12b). Albums and songs are square, films and books
// are posters (2:3). Fixed size, so nothing jumps while images load. If the image is missing or
// fails (Cover Art Archive thumbnails sometimes 404, NOTICED N90) the tile turns into an empty
// gap of the same size, so a list's rows stay aligned. Never used on the globe, map labels or pills.
const SQUARE_KINDS = new Set(['album', 'song']);

const coverWidth = (kind, size) => (SQUARE_KINDS.has(kind) ? size : Math.round((size * 2) / 3));

const Cover = ({ url, kind, size = 36 }) => {
  const [failed, setFailed] = useState(false);
  const shown = Boolean(url) && !failed;
  return (
    <span
      className={`cover-tile${shown ? '' : ' cover-tile--empty'}`}
      style={{ width: coverWidth(kind, size), height: size }}
      aria-hidden="true"
    >
      {shown && (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
};

export default Cover;
