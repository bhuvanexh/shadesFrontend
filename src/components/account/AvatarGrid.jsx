import { useRef } from 'react';
import { AVATAR_IDS, AVATAR_SPRITE } from '../../constants/profile';

/** The 24 preset avatars as an accessible radio group (arrow keys move the selection). */
const AvatarGrid = ({ value, onChange }) => {
  const refs = useRef([]);
  const index = Math.max(0, AVATAR_IDS.indexOf(value));

  const move = (delta) => {
    const next = (index + delta + AVATAR_IDS.length) % AVATAR_IDS.length;
    onChange(AVATAR_IDS[next]);
    refs.current[next]?.focus();
  };

  return (
    <div
      className="acct-avatars"
      role="radiogroup"
      aria-label="Avatar"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          move(1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {AVATAR_IDS.map((id, i) => (
        <button
          key={id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === id}
          aria-label={`Avatar ${i + 1}`}
          tabIndex={i === index ? 0 : -1}
          className="acct-avatar"
          onClick={() => onChange(id)}
        >
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <use href={`${AVATAR_SPRITE}#${id}`} />
          </svg>
        </button>
      ))}
    </div>
  );
};

export default AvatarGrid;
