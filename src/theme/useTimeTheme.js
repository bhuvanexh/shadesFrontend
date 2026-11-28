import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setThemeMode } from '../redux/slices/uiSlice';
import toast from 'react-hot-toast';
import BrightModeToast from '../components/feedback/BrightModeToast';
import { DEFAULT_THEME_MODE, THEME_MODES, ist } from './bands';
import { cssVariables } from './noir';

const ThemeContext = createContext(null);

// A fixed id means flicking the toggle back and forth replaces the toast instead of stacking them.
const showBrightModeToast = () =>
  toast.custom((t) => createElement(BrightModeToast, { visible: t.visible }), {
    id: 'bright-mode',
    duration: 2200,
    position: 'top-center',
  });

// Low-end devices skip decorative texture (spec §15). Read once.
const lowEnd = (() => {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  return cores <= 4 || memory <= 4;
})();

/**
 * One clock and one root writer for the whole app (spec §15). The lighting is a plain pinned
 * choice — Day or Night, Night by default — never time-of-day. Tokens are written as CSS custom
 * properties on <html>, so a lighting change re-themes every page and never touches the map style
 * (paint.js repaints it).
 */
export const TimeThemeProvider = ({ children }) => {
  const dispatch = useDispatch();
  const storedMode = useSelector((state) => state.ui.themeMode);
  const theme = THEME_MODES.includes(storedMode) ? storedMode : DEFAULT_THEME_MODE;
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.lit = 'dark'; // Delhi noir is dark-leaning in every lighting
    root.dataset.lowend = String(lowEnd);
    Object.entries(cssVariables(theme)).forEach(([key, value]) =>
      root.style.setProperty(`--${key}`, value),
    );
  }, [theme]);

  const setMode = useCallback(
    (next) => {
      const mode = THEME_MODES.includes(next) ? next : DEFAULT_THEME_MODE;
      // Only a real switch to Day gets the toast, not re-tapping the already-active Day button.
      if (mode === 'day' && theme !== 'day') showBrightModeToast();
      dispatch(setThemeMode(mode));
    },
    [dispatch, theme],
  );
  const value = useMemo(
    () => ({ theme, mode: theme, setMode, clock: ist(now), lowEnd }),
    [theme, setMode, now],
  );
  return createElement(ThemeContext.Provider, { value }, children);
};

export const useTimeTheme = () => useContext(ThemeContext);
export default useTimeTheme;
