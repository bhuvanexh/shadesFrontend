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
import { THEME_MODES, resolveTheme, ist } from './bands';
import { cssVariables } from './noir';

const ThemeContext = createContext(null);

// Low-end devices skip decorative texture (spec §15). Read once.
const lowEnd = (() => {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  return cores <= 4 || memory <= 4;
})();

/**
 * One clock and one root writer for the whole app (spec §15). The lighting follows Delhi time
 * unless pinned to day or night. Tokens are written as CSS custom properties on <html>, so a
 * lighting change re-themes every page and never touches the map style (paint.js repaints it).
 * `preview` lets the time scrubber show the lighting of the time being previewed.
 */
export const TimeThemeProvider = ({ children }) => {
  const dispatch = useDispatch();
  const storedMode = useSelector((state) => state.ui.themeMode);
  const mode = THEME_MODES.includes(storedMode) ? storedMode : 'auto';
  const [now, setNow] = useState(() => new Date());
  const [preview, setPreview] = useState(null);
  const theme =
    preview && mode === 'auto' ? resolveTheme('auto', preview) : resolveTheme(mode, now);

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
    root.dataset.band = theme;
    root.dataset.lit = 'dark'; // Delhi noir is dark-leaning in every lighting
    root.dataset.lowend = String(lowEnd);
    Object.entries(cssVariables(theme)).forEach(([key, value]) =>
      root.style.setProperty(`--${key}`, value),
    );
  }, [theme]);

  const setMode = useCallback(
    (next) => dispatch(setThemeMode(THEME_MODES.includes(next) ? next : 'auto')),
    [dispatch],
  );
  const value = useMemo(
    () => ({ theme, mode, setMode, clock: ist(now), setPreview, lowEnd }),
    [theme, mode, setMode, now],
  );
  return createElement(ThemeContext.Provider, { value }, children);
};

export const useTimeTheme = () => useContext(ThemeContext);
export default useTimeTheme;
