import { useQueries, useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import axiosClient from '../redux/axiosClient';
import { decodeAreas, decodeDots } from '../map/people/data';
import { decodePickItems, decodePicks } from '../map/people/list';
import { SHADE_ORDER } from '../map/people/config';

// The People globe (spec §7.2–7.3). Public endpoints; when signed in, the server leaves out people
// the viewer blocked or was blocked by, so the viewer id is part of every query key.
export const peopleApi = {
  dots: (shade = 'all') =>
    axiosClient.get('/people/dots', { params: { shade } }).then((r) => r.data),
  areas: (shade = 'all') =>
    axiosClient.get('/people/areas', { params: { shade } }).then((r) => r.data),
  stats: () => axiosClient.get('/people/stats').then((r) => r.data),
  // `covers` (the person preview only) adds cover image URLs to each item.
  picks: (shade, ids, { covers = false } = {}) =>
    axiosClient
      .get('/people/picks', {
        params: { shade, ids: ids.join(','), ...(covers && { covers: 1 }) },
      })
      .then((r) => r.data),
  /** Stats panel (Phase 37): each list's top picks, all time or this week. */
  top: (shade, period = 'all') =>
    axiosClient.get('/people/top', { params: { shade, period } }).then((r) => r.data),
  /** Who on the globe picked an item → { item, people: [{ id, rank, list }] }. */
  byItem: (itemId) => axiosClient.get(`/people/by-item/${itemId}`).then((r) => r.data),
  /** Phase 51: Delhi Night Radio live room broadcasts. */
  radio: () => axiosClient.get('/people/radio').then((r) => r.data),
};

const useViewerId = () => useSelector((state) => state.auth.user?._id || 'visitor');

/** Everyone with a dot, decoded once; shade chips filter on the device (DECISIONS, Phase 4). */
export const usePeopleDots = ({ enabled = true } = {}) => {
  const viewer = useViewerId();
  return useQuery({
    queryKey: ['people', 'dots', viewer],
    queryFn: () => peopleApi.dots('all').then(decodeDots),
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
    enabled,
  });
};

export const usePeopleAreas = (shade, { enabled = true } = {}) => {
  const viewer = useViewerId();
  return useQuery({
    queryKey: ['people', 'areas', shade, viewer],
    queryFn: () => peopleApi.areas(shade).then(decodeAreas),
    staleTime: 5 * 60_000,
    enabled,
  });
};

export const usePeopleStats = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['people', 'stats'],
    queryFn: peopleApi.stats,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
    enabled,
  });

/**
 * Richer list rows for one shade (Phase 10): #1 of each list per person, fetched in chunks of up to
 * 100 ids as the list shows them. Returns { picks: { <id>: [item…] }, pending }.
 */
export const usePeoplePicks = (shade, idChunks) => {
  const viewer = useViewerId();
  return useQueries({
    queries: idChunks.map((ids) => ({
      queryKey: ['people', 'picks', shade, viewer, ids.join(',')],
      queryFn: () => peopleApi.picks(shade, ids).then(decodePicks),
      staleTime: 5 * 60_000,
      enabled: shade !== 'all' && ids.length > 0,
    })),
    combine: (results) => ({
      picks: Object.assign({}, ...results.map((r) => r.data || {})),
      pending: results.some((r) => r.isPending && r.fetchStatus !== 'idle'),
    }),
  });
};

/**
 * Up to 3 titles per list for one person, across every shade they filled (Phase 11: the preview
 * sheet shows more than their single #1 item). One query per shade in SHADE_ORDER, enabled only
 * for shades they filled; shares its cache with usePeoplePicks (same endpoint and key shape).
 * → { music: { artist: [{ title, kind, cover }…], album: […], song: […] } | null, film: …, books: … }
 * Covers come with it (`covers=1`), so this has its own cache key.
 */
export const usePersonTops = (person) => {
  const viewer = useViewerId();
  const id = person?.id;
  const filled = person?.shades || [];
  return useQueries({
    queries: SHADE_ORDER.map((shade) => ({
      queryKey: ['people', 'picks', 'covers', shade, viewer, id],
      queryFn: () => peopleApi.picks(shade, [id], { covers: true }).then(decodePickItems),
      staleTime: 5 * 60_000,
      enabled: Boolean(id) && filled.includes(shade),
    })),
    combine: (results) =>
      Object.fromEntries(SHADE_ORDER.map((shade, i) => [shade, results[i].data?.[id] || null])),
  });
};

/** Stats panel (Phase 37): the counts are shared, so the key needs no viewer. */
export const useTopPicks = (shade, period) =>
  useQuery({
    queryKey: ['people', 'top', shade, period],
    queryFn: () => peopleApi.top(shade, period),
    staleTime: 5 * 60_000,
  });

/** Who picked one item; blocks apply per viewer. */
export const useByItem = (itemId) => {
  const viewer = useViewerId();
  return useQuery({
    queryKey: ['people', 'by-item', itemId, viewer],
    queryFn: () => peopleApi.byItem(itemId),
    enabled: Boolean(itemId),
    staleTime: 60_000,
  });
};

export const useNightRadio = ({ enabled = true } = {}) => {
  const viewer = useViewerId();
  return useQuery({
    queryKey: ['people', 'radio', viewer],
    queryFn: peopleApi.radio,
    enabled,
    staleTime: 60_000,
  });
};
