import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

// Map state lives in the URL so every view can be linked and the back button works
// (spec §7.1): ?mode=people|events&shade=all|music|film|books&event=<id>.
// Panel routes (/me, /u/:username, …) keep these params, so closing a panel returns to the same
// map view.

export const MODES = ['people', 'events'];
export const SHADE_FILTERS = ['all', 'music', 'film', 'books'];

export const parseMapState = (params) => {
  const mode = MODES.includes(params.get('mode')) ? params.get('mode') : 'people';
  const shade = SHADE_FILTERS.includes(params.get('shade')) ? params.get('shade') : 'all';
  const event = mode === 'events' ? params.get('event') || null : null;
  return { mode, shade, event };
};

/** Next search string after applying `changes` (null removes a param). Defaults are omitted. */
export const nextSearch = (params, changes) => {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined) next.delete(key);
    else next.set(key, value);
  }
  if (next.get('mode') === 'people') next.delete('mode');
  if (next.get('shade') === 'all') next.delete('shade');
  if (next.get('mode') !== 'events') next.delete('event');
  const s = next.toString();
  return s ? `?${s}` : '';
};

export const useMapUrlState = () => {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => parseMapState(params), [params]);

  // Each change is a history entry, so Back steps through mode, shade and event changes.
  const update = useCallback(
    (changes, { replace = false } = {}) =>
      setParams((current) => new URLSearchParams(nextSearch(current, changes)), { replace }),
    [setParams],
  );

  return {
    ...state,
    setMode: useCallback((mode) => update({ mode, event: null }), [update]),
    setShade: useCallback((shade) => update({ shade }), [update]),
    setEvent: useCallback((event) => update({ event }), [update]),
    search: nextSearch(params, {}),
  };
};

export default useMapUrlState;
