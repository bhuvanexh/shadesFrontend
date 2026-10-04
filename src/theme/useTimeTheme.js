import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setThemeMode } from '../redux/slices/uiSlice';
import { resolveTheme, ist } from './bands';
import { PALETTES, uiTokens } from './palettes';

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
export const useTimeTheme = (effectiveTime = new Date()) => {
  const dispatch = useDispatch();
  const mode = useSelector((s) => s.ui.themeMode) || 'auto';

  const [theme, setTheme] = useState(() => resolveTheme(mode));
  const [clock, setClock] = useState(() => ist());

  // One interval drives both the band check and the clock display. Splitting
  // them into two timers would just mean two wakeups for the same work.
  useEffect(() => {
    const tick = () => {
      setClock(ist());
      setTheme(resolveTheme(mode, effectiveTime));
    };
    tick(); // resolve immediately on mode change rather than waiting a tick
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [mode, effectiveTime]);

  // The <html> attribute is the single source of truth for UI colour. Writing it
  // here — rather than in each component — keeps the DOM and React in step.
  useEffect(() => {
    const root = document.documentElement;
    const palette = PALETTES[theme];
    const tokens = uiTokens(theme);
    root.dataset.theme = theme;
    root.dataset.band = theme;
    root.dataset.lit = theme === 'dusk' || theme === 'night' ? 'dark' : 'light';
    Object.entries({ ui: tokens.ui, ink: tokens.ink, soft: tokens.soft, pop: tokens.pop,
      'pop-ink': tokens.popInk, edge: tokens.edge, shadow: tokens.shadow || 'transparent', landish: palette.land,
      g0: PALETTES.dawn.ring, g1: PALETTES.day.ring, g2: PALETTES.dusk.ring, g3: PALETTES.night.road,
    }).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
  }, [theme]);

  const setMode = useCallback(
    (next) => dispatch(setThemeMode(next)),
    [dispatch],
  );

  return { theme, mode, setMode, clock };
};

export default useTimeTheme;
