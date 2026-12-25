import { Link, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import './play.css';

/**
 * The full-screen page behind the daily puzzle, the friend quiz and the group vote (Phase 55). People
 * land here straight from a chat, so it says what Shades is and always has a way to the map.
 */
const PlayFrame = ({ label, children, wide = false }) => {
  const navigate = useNavigate();
  return (
    <div className="pl-layer" role="dialog" aria-label={label}>
      <main className={`pl-shell${wide ? ' is-wide' : ''}`}>
        <header className="pl-top">
          <Link to="/" className="pl-brand">
            SHADES<span>Delhi, by taste</span>
          </Link>
          <button
            type="button"
            className="pl-close"
            aria-label="Close"
            onClick={() => navigate('/')}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {children}
      </main>
    </div>
  );
};

export default PlayFrame;
