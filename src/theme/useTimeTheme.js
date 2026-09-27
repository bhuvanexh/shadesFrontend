import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setThemeMode } from '../redux/slices/uiSlice';
import { resolveTheme, ist } from './bands';

// How often to re-check the IST band. A band boundary is a wall-clock event we
// cannot subscribe to, so we poll. 30s means a rollover lands within half a
// minute, which is imperceptible for a colour fade and costs nothing.
const TICK_MS = 30_000;

/**
 * Resolves the active time-of-day theme and keeps <html data-theme> in sync.
 *
 * Returns { theme, mode, setMode, clock } where:
 *   theme — the concrete theme id in effect ('dawn' | 'day' | 'dusk' | 'night')
 *   mode  — 'auto' or a pinned theme id (persisted in uiSlice)
 *   clock — { hm, ap } current IST time, ticking, for the clock HUD
 */
export const useTimeTheme = () => {
  const dispatch = useDispatch();
  const mode = useSelector((s) => s.ui.themeMode) || 'auto';

  const [theme, setTheme] = useState(() => resolveTheme(mode));
  const [clock, setClock] = useState(() => ist());

  // One interval drives both the band check and the clock display. Splitting
  // them into two timers would just mean two wakeups for the same work.
  useEffect(() => {
    const tick = () => {
      setClock(ist());
      setTheme(resolveTheme(mode));
    };
    tick(); // resolve immediately on mode change rather than waiting a tick
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [mode]);

  // The <html> attribute is the single source of truth for UI colour. Writing it
  // here — rather than in each component — keeps the DOM and React in step.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setMode = useCallback(
    (next) => dispatch(setThemeMode(next)),
    [dispatch],
  );

  return { theme, mode, setMode, clock };
};

export default useTimeTheme;
