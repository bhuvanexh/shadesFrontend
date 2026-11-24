import axios from 'axios';
import toast from 'react-hot-toast';
import { persistor, store } from './store';
import { logout } from './slices/authSlice';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  headers: { 'Content-Type': 'application/json' },
  // A slow network fails with a clear message instead of a spinner that never ends.
  timeout: 20_000,
});

axiosClient.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || 'Something went wrong';

    if (status === 401) {
      // Only treat a 401 as session expiry for authenticated requests. Public
      // endpoints (e.g. /geo/* on the sign-in sheet) can 401 while the user is
      // logged out — forcing logout+redirect there would bounce people off the
      // registration flow to /login. Bail unless we actually hold a token.
      const hasToken = Boolean(store.getState().auth.token);
      if (hasToken) {
        store.dispatch(logout());
        // A banned account (spec §14) is told why, instead of a silent sign-out.
        const suspended = error.response?.data?.code === 'ACCOUNT_SUSPENDED';
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          // Save the sign-out before the page reloads, or the old token comes back with it and
          // the next request is refused again.
          const go = () => {
            window.location.href = suspended ? '/login?suspended=1' : '/login';
          };
          persistor.flush().then(go, go);
        }
      }
    } else if (status === 403) {
      // Errors with a code (MUTED, PROFILE_GATE, GOOGLE_REQUIRED…) are explained by the screen.
      if (!error.response?.data?.code) toast.error('You do not have permission for that.');
    } else if (status === 429) {
      const url = error.config?.url || '';
      if (url.startsWith('/matching/')) {
        toast.error("You've reached this week's limit");
      } else if (url.startsWith('/base/') || url.startsWith('/fistbumps')) {
        // These screens explain their own limits (composer countdown, bump messages).
      } else {
        toast.error('Too many requests. Try again shortly.');
      }
    } else if (status >= 500) {
      toast.error(message);
    } else if (!error.response && !axios.isCancel(error)) {
      // No answer at all: offline (the banner explains), a timeout, or the server is down.
      // One toast at a time (same id), whatever the number of failed requests.
      if (navigator.onLine !== false) {
        toast.error(
          error.code === 'ECONNABORTED'
            ? 'The network is slow. Try again in a moment.'
            : 'Couldn’t reach Shades. Check your connection.',
          { id: 'network' },
        );
      }
    }
    return Promise.reject(error);
  },
);

export default axiosClient;
