import { useState } from 'react';
import { PROVIDER_CREDIT } from '../../shades/registry';
import './shades.css';

// TMDB's terms require their approved logo plus this exact notice. Put the approved logo from
// https://www.themoviedb.org/about/logos-attribution at frontend/public/attribution/tmdb.svg and it
// appears here automatically (NOTICED N26).
export const TMDB_NOTICE =
  'This product uses the TMDB API but is not endorsed or certified by TMDB.';

const TmdbLogo = () => {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return <img src="/attribution/tmdb.svg" alt="TMDB" onError={() => setMissing(true)} />;
};

/** Data credit for one provider ("musicbrainz" | "tmdb" | "openlibrary"), or all of them. */
const Credits = ({ provider, className }) => {
  const providers = provider ? [provider] : Object.keys(PROVIDER_CREDIT);
  return (
    <div className={`shade-credits ${className || ''}`}>
      {providers.map((key) => (
        <span key={key} className="inline-flex items-center gap-1">
          {key === 'tmdb' && <TmdbLogo />}
          <span>
            {key === 'tmdb'
              ? 'Film data from '
              : key === 'musicbrainz'
                ? 'Music data from '
                : 'Book data from '}
            <a
              href={PROVIDER_CREDIT[key].url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {PROVIDER_CREDIT[key].name}
            </a>
            {key === 'tmdb' && `. ${TMDB_NOTICE}`}
          </span>
        </span>
      ))}
    </div>
  );
};

export default Credits;
