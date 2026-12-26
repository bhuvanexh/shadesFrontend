import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { shadesApi } from '../api/shades';
import { searchItunes } from '../api/itunes';
import useDebounce from '../hooks/useDebounce';
import {
  LIVE_BELOW,
  buildOptions,
  defaultIndex,
  isMusicKind,
  localIsCertain,
  minQueryLength,
  strongCount,
} from './pickerLogic';

/**
 * Searching for a song, film, book… as someone types (spec §5.2): our own index on every keystroke,
 * then Apple's India catalogue from this browser after a pause (music, unless our answer is already
 * certain), and MusicBrainz only when Apple can't answer. `resting`: what to list when nothing is typed.
 *   options  — the answers in their final order; the last one offers the typed text (`addAsText`)
 *   first    — the one Enter takes
 *   settled  — the order won't change any more
 */
const useItemSearch = (kind, query, { resting } = {}) => {
  const music = isMusicKind(kind);
  const minLength = minQueryLength(kind);
  const typed = query.trim();
  const debounced = useDebounce(typed, music ? 160 : 250);
  const paused = useDebounce(typed, 400); // Apple is asked only after a pause in typing
  const searching = typed.length >= minLength;

  // 1. our own index, every keystroke (instant)
  const local = useQuery({
    queryKey: ['catalog-search', music ? 'local' : 'all', kind, debounced.toLowerCase()],
    queryFn: () => shadesApi.search({ kind, q: debounced, source: music ? 'local' : undefined }),
    enabled: debounced.length >= minLength,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData, // no flash of "empty" between keystrokes
    retry: false,
  });
  const localHits = local.data || [];
  const localReady = local.isSuccess && !local.isPlaceholderData;
  const certain = music && localReady && localIsCertain(localHits, typed);

  // 2. Apple's India catalogue, from this browser, unless our answer is already certain
  const askApple = music && paused.length >= 3 && paused === debounced && localReady && !certain;
  const apple = useQuery({
    queryKey: ['catalog-itunes', kind, paused.toLowerCase()],
    queryFn: () => searchItunes(kind, paused),
    enabled: askApple,
    staleTime: Infinity,
    retry: false, // refused or failed: it rests for a minute and MusicBrainz stands in
  });
  const appleHits = askApple && apple.data ? apple.data : [];

  // 3. MusicBrainz through our server: only when Apple can't answer (refused, resting, failed, or
  //    found nothing) and our index has fewer than 3 real answers.
  const appleOut = askApple && (apple.isError || (apple.isSuccess && !appleHits.length));
  const liveWanted =
    music && appleOut && localReady && strongCount(localHits, debounced) < LIVE_BELOW;
  const live = useQuery({
    queryKey: ['catalog-search', 'live', kind, debounced.toLowerCase()],
    queryFn: () => shadesApi.search({ kind, q: debounced, source: 'live' }),
    enabled: liveWanted,
    staleTime: 10 * 60 * 1000,
    retry: false, // a live failure is silent: the typed row is always there
  });

  const options = buildOptions({
    typed: searching ? typed : '',
    suggestions: searching ? localHits : resting || [],
    external: searching ? appleHits : [],
    live: searching && liveWanted && live.data ? live.data : [],
  });

  // Settled = the order is final: the index answered for exactly this text and, unless its answer
  // was certain, Apple (and MusicBrainz, when it stands in) has answered too. Until then no row
  // looks chosen and Enter waits, so the most popular match, not merely the quickest, is taken.
  const fresh = debounced === typed && localReady && !local.isFetching;
  const externalDone =
    !music ||
    certain ||
    typed.length < 3 ||
    (paused === typed && !(askApple && apple.isFetching) && !(liveWanted && live.isFetching));

  return {
    typed,
    debounced,
    searching,
    options,
    first: defaultIndex(options),
    found: options.some((o) => !o.addAsText),
    settled: !searching || (fresh && externalDone),
    failed: local.isError,
    busy: local.error?.response?.data?.code === 'CATALOG_BUSY',
    fromApple: appleHits.length > 0,
  };
};

export default useItemSearch;
