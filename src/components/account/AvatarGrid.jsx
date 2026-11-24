import { useRef } from 'react';
import { AVATAR_IDS, avatarSrc, avatarSrcSet } from '../../constants/profile';

/** The preset avatars as an accessible radio group (arrow keys move the selection). */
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
          <img
            src={avatarSrc(id)}
            srcSet={avatarSrcSet(id)}
            sizes="80px"
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </button>
      ))}
    </div>
  );
};

export default AvatarGrid;
