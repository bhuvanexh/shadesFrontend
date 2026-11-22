import { useEffect, useRef, useState } from 'react';
import {
  GOOGLE_CLIENT_ID,
  GOOGLE_MOCK,
  mockGoogleCredential,
  renderGoogleButton,
} from '../../auth/googleIdentity';

/**
 * Google's own button (and One Tap when `oneTap`), handing the ID token to onCredential.
 * In development with VITE_GOOGLE_AUTH_MOCK=true and no client id, shows a mock sign-in instead.
 */
const GoogleSignInButton = ({ onCredential, oneTap = false, disabled = false }) => {
  const ref = useRef(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;
  const [error, setError] = useState('');
  const [mockEmail, setMockEmail] = useState('');

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !ref.current) return undefined;
    let cleanup = () => {};
    let cancelled = false;
    renderGoogleButton(ref.current, (credential) => handler.current?.(credential), { oneTap })
      .then((fn) => {
        if (cancelled) fn();
        else cleanup = fn;
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [oneTap]);

  if (GOOGLE_CLIENT_ID) {
    return (
      <div className="space-y-1" aria-disabled={disabled}>
        <div
          ref={ref}
          className="acct-google"
          style={disabled ? { pointerEvents: 'none', opacity: 0.6 } : undefined}
        />
        {error && (
          <p className="acct-status" data-state="error">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (GOOGLE_MOCK) {
    return (
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          onCredential(mockGoogleCredential(mockEmail));
        }}
      >
        <label className="text-xs text-slate-500" htmlFor="mock-google-email">
          Development: mock Google account (email)
        </label>
        <div className="flex gap-2">
          <input
            id="mock-google-email"
            className="input-soft flex-1"
            type="email"
            placeholder="you@example.com"
            value={mockEmail}
            onChange={(e) => setMockEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary" disabled={disabled}>
            Mock Google
          </button>
        </div>
      </form>
    );
  }

  return (
    <p className="acct-note">
      Google sign-in isn’t set up here yet (missing <code>VITE_GOOGLE_CLIENT_ID</code>). You can
      still continue as a guest.
    </p>
  );
};

export default GoogleSignInButton;
