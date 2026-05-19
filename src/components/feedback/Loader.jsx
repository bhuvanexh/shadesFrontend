import clsx from 'clsx';

// Signature paper-plane loader. Uses the `animate-paper-drift` keyframe from
// tailwind.config.js. Replaces every spinner across the app.
const Loader = ({ size = 48, className, label }) => (
  <div className={clsx('flex flex-col items-center justify-center gap-2', className)}>
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={label || 'Loading'}
      className="animate-paper-drift origin-center text-periwinkle-400"
    >
      <defs>
        <linearGradient id="paper-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FAF8F3" />
          <stop offset="100%" stopColor="#E8EAFF" />
        </linearGradient>
      </defs>
      <g
        fill="url(#paper-fill)"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M4 30 L60 6 L40 58 L30 38 Z" />
        <path d="M4 30 L30 38 L40 58" fill="none" />
        <path d="M30 38 L60 6" fill="none" opacity="0.5" />
      </g>
    </svg>
    {label && <p className="text-sm text-slate-600">{label}</p>}
  </div>
);

export default Loader;
