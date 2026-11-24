import clsx from 'clsx';
import { User } from 'lucide-react';
import { AVATARS, avatarSrc, avatarSrcSet } from '../../constants/profile';

const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};
// Rendered width in CSS px, so the browser picks the 96 px or 256 px file for the screen density.
const PX = { xs: 24, sm: 32, md: 40, lg: 64, xl: 80 };

const initialFor = (username) => {
  if (!username) return '';
  return username.trim().charAt(0).toUpperCase();
};

/**
 * A preset avatar image (spec §4.4: no photo uploads). Pass `avatarId` (one of AVATAR_IDS);
 * falls back to the username's initial, then a generic icon.
 */
const Avatar = ({ avatarId, username, size = 'md', className }) => {
  const cls = clsx(
    'inline-flex items-center justify-center rounded-pill overflow-hidden bg-periwinkle-100 text-periwinkle-700 font-semibold shrink-0',
    SIZES[size] || SIZES.md,
    className,
  );

  if (AVATARS[avatarId]) {
    return (
      <span className={cls}>
        <img
          src={avatarSrc(avatarId)}
          srcSet={avatarSrcSet(avatarId)}
          sizes={`${PX[size] || PX.md}px`}
          alt={username ? `@${username}` : 'Avatar'}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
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
