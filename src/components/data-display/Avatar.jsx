import clsx from 'clsx';
import { User } from 'lucide-react';

const SIZES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

const initialFor = (username) => {
  if (!username) return '';
  return username.trim().charAt(0).toUpperCase();
};

const Avatar = ({ src, username, size = 'md', className }) => {
  const cls = clsx(
    'inline-flex items-center justify-center rounded-pill overflow-hidden bg-periwinkle-100 text-periwinkle-700 font-semibold shrink-0',
    SIZES[size] || SIZES.md,
    className,
  );

  if (src) {
    return (
      <span className={cls}>
        <img src={src} alt={username || ''} className="w-full h-full object-cover" loading="lazy" />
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
