// Shared visual shell for the sign-in sheet and the profile sheet. On phones the card sits at
// the bottom like a sheet (account.css); Phase 3 moves this over the shared map.

import clsx from 'clsx';
import ThemeDial from '../../components/map-ui/ThemeDial';
import useTimeTheme from '../../theme/useTimeTheme';

const PaperPlaneDecoration = () => (
  <svg
    aria-hidden
    className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
    viewBox="0 0 800 800"
    preserveAspectRatio="xMidYMid slice"
  >
    <defs>
      <linearGradient id="plane-a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="var(--app-accent-soft)" />
        <stop offset="100%" stopColor="var(--app-page)" />
      </linearGradient>
    </defs>
    <g fill="url(#plane-a)" stroke="var(--app-pop)" strokeWidth="1.5" strokeLinejoin="round">
      <g className="animate-paper-drift" style={{ transformOrigin: '120px 180px' }}>
        <path d="M40 200 L220 90 L150 280 L110 220 Z" />
      </g>
      <g
        className="animate-paper-drift"
        style={{ animationDelay: '-2s', transformOrigin: '640px 580px' }}
      >
        <path d="M580 520 L760 480 L700 660 L640 600 Z" />
      </g>
    </g>
  </svg>
);

const AuthShell = ({ title, subtitle, children, footer, wrapClassName }) => {
  const { mode, setMode } = useTimeTheme();
  return (
    <main
      className={clsx(
        'min-h-screen flex items-center justify-center bg-cream-50 px-4 py-20 relative overflow-hidden',
        wrapClassName,
      )}
    >
      <ThemeDial mode={mode} onChange={setMode} />
      <PaperPlaneDecoration />
      <section className="relative z-10 w-full max-w-md">
        <div className="card-soft space-y-6">
          <header className="space-y-1 text-center">
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">{title}</h1>
            {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
          </header>
          {children}
        </div>
        {footer && <div className="mt-4 text-center text-sm text-slate-600">{footer}</div>}
      </section>
    </main>
  );
};

export default AuthShell;
