import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

// Map state lives in the URL so every view can be linked and the back button works
// (spec §7.1): ?mode=people|events&shade=all|music|film|books, plus the open thing:
// ?event=<id>, ?when=today|tomorrow|weekend|week (default: all upcoming), ?types=<id>,<id> and ?price=free|paid in
// Events mode, ?person=<id>,
// ?area=<cell> or ?list=view|near (the people list, Phase 10) in People mode.
// Panel routes (/me, /u/:username, …) keep these params, so closing a panel returns to the same
// map view.

export const MODES = ['people', 'events'];
export const SHADE_FILTERS = ['all', 'music', 'film', 'books'];
export const WHEN = ['upcoming', 'today', 'tomorrow', 'weekend', 'week'];
export const LISTS = ['view', 'near'];
export const PRICES = ['free', 'paid'];
const ID = /^[A-Za-z0-9_-]{1,40}$/; // event ids may carry a date: <id>_<YYYYMMDD>
const MAX_TYPES = 20;

/** Pure: ?types= → unique valid ids, in order. */
export const parseTypes = (raw) =>
  [...new Set(String(raw || '').split(','))].filter((id) => ID.test(id)).slice(0, MAX_TYPES);

// signedIn false (a visitor, Phase 23): People needs an account, so everything reads as Events.
export const parseMapState = (params, { signedIn = true } = {}) => {
  const asked = MODES.includes(params.get('mode')) ? params.get('mode') : 'people';
  const mode = signedIn ? asked : 'events';
  const shade = SHADE_FILTERS.includes(params.get('shade')) ? params.get('shade') : 'all';
  const valid = (key) => (ID.test(params.get(key) || '') ? params.get(key) : null);
  const events = mode === 'events';
  return {
    mode,
    shade,
    event: events ? valid('event') : null,
    when: events && WHEN.includes(params.get('when')) ? params.get('when') : 'upcoming',
    types: events ? parseTypes(params.get('types')) : [],
    price: events && PRICES.includes(params.get('price')) ? params.get('price') : null,
    person: events ? null : valid('person'),
    area: events ? null : valid('area'),
    list: !events && LISTS.includes(params.get('list')) ? params.get('list') : null,
  };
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
  if (next.get('when') === 'upcoming') next.delete('when');
  if (next.get('mode') === 'events') {
    next.delete('person');
    next.delete('area');
    next.delete('list');
  } else {
    next.delete('event');
    next.delete('when');
    next.delete('types');
    next.delete('price');
  }
  if (next.get('types') === '') next.delete('types');
  const s = next.toString();
  return s ? `?${s}` : '';
};

export const useMapUrlState = ({ signedIn = true } = {}) => {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => parseMapState(params, { signedIn }), [params, signedIn]);

  // Each change is a history entry, so Back steps through mode, shade and open things.
  const update = useCallback(
    (changes, { replace = false } = {}) =>
      setParams((current) => new URLSearchParams(nextSearch(current, changes)), { replace }),
    [setParams],
  );

  return {
    ...state,
    setMode: useCallback(
      (mode, { replace = false } = {}) =>
        update(
          {
            mode,
            event: null,
            person: null,
            area: null,
            list: null,
            when: null,
            types: null,
            price: null,
          },
          { replace },
        ),
      [update],
    ),
    setShade: useCallback((shade) => update({ shade }), [update]),
    setEvent: useCallback((event) => update({ event }), [update]),
    setWhen: useCallback((when) => update({ when, event: null }), [update]),
    // Several event types at once; an empty list means every type.
    setTypes: useCallback(
      (types) => update({ types: types.length ? types.join(',') : null, event: null }),
      [update],
    ),
    setPrice: useCallback((price) => update({ price, event: null }), [update]),
    // Every events filter back to its default in one history step (Phase 11).
    clearEventFilters: useCallback(
      () => update({ types: null, price: null, when: null, event: null }),
      [update],
    ),
    setPerson: useCallback((person) => update({ person }), [update]),
    setArea: useCallback((area) => update({ area, person: null, list: null }), [update]),
    setList: useCallback((list) => update({ list, person: null, area: null }), [update]),
    // The intro closed (spec §16): it starts on Events or People; ?intro=1 is dropped.
    finishIntro: useCallback(
      (mode) => update({ mode, shade: 'all', intro: null, event: null }, { replace: true }),
      [update],
    ),
    // Links to panels never carry ?intro=1 (closing a panel doesn't replay the intro) or the sign-in
    // sheet's ?reason= and ?next=.
    search: nextSearch(params, { intro: null, reason: null, next: null }),
  };
};

export default useMapUrlState;
