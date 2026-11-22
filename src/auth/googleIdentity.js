// Google Identity Services (spec §4.3): the "Sign in with Google" button and One Tap.
// The script is loaded on demand, only where a sign-in surface is shown, so visitors who just
// browse never download it. It returns a Google ID token (a JWT credential) that our backend
// verifies and swaps for our own session token.
//
// Development without a real OAuth client: with VITE_GOOGLE_AUTH_MOCK=true (and the backend's
// GOOGLE_AUTH_MOCK=true) the UI offers a mock sign-in that sends "mock:<sub>:<email>" tokens.
// import.meta.env.DEV is false in production builds, so that path is removed from them.

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const GOOGLE_MOCK = import.meta.env.DEV && import.meta.env.VITE_GOOGLE_AUTH_MOCK === 'true';
export const googleAvailable = () => Boolean(GOOGLE_CLIENT_ID) || GOOGLE_MOCK;

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let scriptPromise = null;

export const loadGoogleIdentity = () => {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  scriptPromise ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () =>
      window.google?.accounts?.id
        ? resolve(window.google.accounts.id)
        : reject(new Error('Google sign-in did not load'));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Google sign-in could not load. Check your connection.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

// GIS keeps one global callback; route it to whichever surface is mounted.
let activeHandler = null;
let initialisedFor = null;

const ensureInitialised = (gis) => {
  if (initialisedFor === GOOGLE_CLIENT_ID) return;
  gis.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: (response) => activeHandler?.(response.credential),
    auto_select: false,
    cancel_on_tap_outside: true,
    context: 'signin',
    ux_mode: 'popup',
    itp_support: true,
    use_fedcm_for_prompt: true,
  });
  initialisedFor = GOOGLE_CLIENT_ID;
};

/**
 * Render the Google button into `element` and route credentials to `onCredential`.
 * Returns a cleanup function.
 */
export const renderGoogleButton = async (element, onCredential, { oneTap = false, width } = {}) => {
  const gis = await loadGoogleIdentity();
  ensureInitialised(gis);
  activeHandler = onCredential;
  gis.renderButton(element, {
    type: 'standard',
    theme: 'filled_black',
    size: 'large',
    text: 'continue_with',
    shape: 'pill',
    logo_alignment: 'left',
    width: width || Math.min(element.clientWidth || 320, 400),
  });
  if (oneTap) gis.prompt();
  return () => {
    if (activeHandler === onCredential) activeHandler = null;
    if (oneTap) gis.cancel();
  };
};

/** Development-only fake credential understood by the backend's GOOGLE_AUTH_MOCK. */
export const mockGoogleCredential = (email) => {
  const clean = String(email || '')
    .trim()
    .toLowerCase();
  const sub = clean.replace(/[^a-z0-9]/g, '').slice(0, 40) || 'devuser';
  return `mock:${sub}:${clean || `${sub}@example.com`}`;
};
