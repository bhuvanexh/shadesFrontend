import { WifiOff } from 'lucide-react';
import useOnline from '../../hooks/useOnline';

/**
 * Shown while the browser is offline. What's already loaded stays on screen; lists refresh by
 * themselves when the connection comes back (TanStack Query refetches on reconnect).
 */
const OfflineBanner = () => {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="offline-banner" role="status">
      <WifiOff size={16} aria-hidden="true" />
      <span>
        You’re offline. You can keep browsing what’s loaded; it refreshes when you’re back.
      </span>
    </div>
  );
};

export default OfflineBanner;
