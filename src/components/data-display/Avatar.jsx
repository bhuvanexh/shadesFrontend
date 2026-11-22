import clsx from 'clsx';
import { User } from 'lucide-react';
import { AVATAR_IDS, AVATAR_SPRITE } from '../../constants/profile';

const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

const initialFor = (username) => {
  if (!username) return '';
  return username.trim().charAt(0).toUpperCase();
};

/**
 * A preset illustrated avatar (spec §4.4: no photo uploads). Pass `avatarId` (av01–av24);
 * falls back to the username's initial, then a generic icon.
 */
const Avatar = ({ avatarId, username, size = 'md', className }) => {
  const cls = clsx(
    'inline-flex items-center justify-center rounded-pill overflow-hidden bg-periwinkle-100 text-periwinkle-700 font-semibold shrink-0',
    SIZES[size] || SIZES.md,
    className,
  );

  if (AVATAR_IDS.includes(avatarId)) {
    return (
      <span className={cls}>
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
          role="img"
          aria-label={username ? `@${username}` : 'Avatar'}
        >
          <use href={`${AVATAR_SPRITE}#${avatarId}`} />
        </svg>
      </span>
    );
  }
  if (username) {
    return <span className={cls}>{initialFor(username)}</span>;
  }
  return (
    <span className={cls}>
      <User className="w-1/2 h-1/2" />
    </span>
  );
};

export default Avatar;
