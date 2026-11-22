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
import { resolveTheme, ist } from './bands';
import { PALETTES, uiTokens, isDark } from './palettes';

const ThemeContext = createContext(null);

// One clock and one root writer, shared by every route and map.
export const TimeThemeProvider = ({ children }) => {
  const dispatch = useDispatch();
  const storedMode = useSelector((state) => state.ui.themeMode);
  const mode = storedMode === 'night' ? 'night' : 'auto';
  const [now, setNow] = useState(() => new Date());
  const theme = resolveTheme(mode, now);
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
    const palette = PALETTES[theme];
    const tokens = uiTokens(theme);
    const dark = isDark(theme);
    root.dataset.theme = theme;
    root.dataset.band = theme;
    root.dataset.lit = dark ? 'dark' : 'light';
    Object.entries({
      ui: tokens.ui,
      ink: tokens.ink,
      soft: tokens.soft,
      pop: tokens.pop,
      'pop-ink': tokens.popInk,
      edge: tokens.edge,
      shadow: tokens.shadow || 'transparent',
      landish: palette.land,
      g0: PALETTES.dawn.ring,
      g1: PALETTES.day.ring,
      g2: PALETTES.dusk.ring,
      g3: PALETTES.night.road,
      'app-page':
        theme === 'dusk'
          ? '#1b102b'
          : theme === 'night'
            ? '#070813'
            : theme === 'dawn'
              ? '#fff5ef'
              : '#f4f6fb',
      'app-surface': theme === 'dusk' ? '#271a36' : theme === 'night' ? '#121426' : '#ffffff',
      'app-surface-alt':
        theme === 'dusk'
          ? '#342344'
          : theme === 'night'
            ? '#1c2036'
            : theme === 'dawn'
              ? '#f9eae1'
              : '#eceef5',
      'app-input':
        theme === 'dusk'
          ? '#21142e'
          : theme === 'night'
            ? '#0c0e1c'
            : theme === 'dawn'
              ? '#fff8f5'
              : '#f7f8fc',
      'app-text': tokens.ink,
      'app-muted': dark ? '#b7aecf' : '#626272',
      'app-border': dark ? '#49405e' : '#d8d5e0',
      'app-pop': dark ? tokens.pop : theme === 'dawn' ? '#c92f46' : '#d31e40',
      'app-pop-ink': dark ? '#0b0d1f' : '#ffffff',
      'app-accent-soft': dark ? '#273744' : theme === 'dawn' ? '#ffe3db' : '#ffe3e9',
      'app-shadow': dark ? '0 8px 32px rgba(0,0,0,.3)' : '0 8px 32px rgba(55,70,110,.09)',
      'app-topbar': dark ? 'rgba(18,20,38,.94)' : 'rgba(255,255,255,.94)',
    }).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
  }, [theme]);

  const setMode = useCallback(
    (next) => dispatch(setThemeMode(next === 'night' ? 'night' : 'auto')),
    [dispatch],
  );
  const value = useMemo(
    () => ({ theme, mode, setMode, clock: ist(now) }),
    [theme, mode, setMode, now],
  );
  return createElement(ThemeContext.Provider, { value }, children);
};

export const useTimeTheme = () => useContext(ThemeContext);
export default useTimeTheme;
