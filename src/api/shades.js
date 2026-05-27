import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';

export const shadesApi = {
  listDefinitions: () => axiosClient.get('/shades').then((r) => r.data),
  getMyShades: () => axiosClient.get('/shades/me').then((r) => r.data),
  fillShade: ({ shadeId, data }) =>
    axiosClient.post(`/shades/${shadeId}/fill`, data).then((r) => r.data),
  // body shape varies per shade — cinema sends { username }, books { url }.
  // Callers (onboarding/FillShadeStep + pages/shades/UnlockShade) wrap the
  // raw value using shadeRegistry[shadeId].linkInputField.
  fillFromLink: ({ shadeId, body }) =>
    axiosClient.post(`/shades/${shadeId}/fill-from-link`, body).then((r) => r.data),
  getAnalysisStatus: (shadeId) =>
    axiosClient.get(`/shades/${shadeId}/analysis-status`).then((r) => r.data),
  updateShade: ({ shadeId, data }) =>
    axiosClient.patch(`/shades/${shadeId}`, data).then((r) => r.data),
  deleteShade: (shadeId) =>
    axiosClient.delete(`/shades/${shadeId}`).then((r) => r.data),
  searchArtists: (q) =>
    axiosClient.get('/shades/music/search-artists', { params: { q } }).then((r) => r.data),
};

export const useShadeDefinitions = () =>
  useQuery({
    queryKey: ['shade-definitions'],
    queryFn: shadesApi.listDefinitions,
    staleTime: Infinity,
  });

export const useMyShades = (options = {}) =>
  useQuery({
    queryKey: ['my-shades'],
    queryFn: shadesApi.getMyShades,
    ...options,
  });

export const useFillShade = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.fillShade,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      toast.success('Shade unlocked');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not save that shade');
    },
  });
};

export const useFillFromLink = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.fillFromLink,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      return data; // { jobId, status: 'pending' }
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not queue analysis');
    },
  });
};

// Polls the analysis-status endpoint every 2s while pending/analyzing,
// then stops on ready/failed. Hard cap at 90s — past that we set a synthetic
// `timedOut: true` flag on the cached data so the UI can surface a retry path
// instead of spinning forever.
//
// The naïve approach (storing _firstSeenAt inside queryFn) is wrong because
// every successful poll OVERWRITES the cached object, resetting the timer.
// We track the start time in a ref + flip a useState boolean exactly once via
// a setTimeout — that forces a render so consumers see `timedOut: true`.
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 90 * 1000;

export const useShadeAnalysisStatus = (shadeId, enabled = false) => {
  const startedAtRef = useRef(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!enabled || !shadeId) {
      startedAtRef.current = null;
      setTimedOut(false);
      return undefined;
    }
    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
      setTimedOut(false);
    }
    const elapsed = Date.now() - startedAtRef.current;
    const remaining = Math.max(0, POLL_TIMEOUT_MS - elapsed);
    const timer = setTimeout(() => setTimedOut(true), remaining);
    return () => clearTimeout(timer);
  }, [enabled, shadeId]);

  const query = useQuery({
    queryKey: ['shade-analysis-status', shadeId],
    queryFn: () => shadesApi.getAnalysisStatus(shadeId),
    enabled: enabled && !!shadeId,
    refetchInterval: (q) => {
      const status = q.state.data?.analysisStatus;
      if (status !== 'pending' && status !== 'analyzing') return false;
      if (timedOut) return false;
      return POLL_INTERVAL_MS;
    },
  });

  // Surface `timedOut` to consumers on the same object shape the page expects.
  const data = query.data ? { ...query.data, timedOut } : query.data;
  return { ...query, data };
};

export const useUpdateShade = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.updateShade,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      toast.success('Shade updated');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not update shade');
    },
  });
};

// Powers the Music fill form's "Top artists" autocomplete. The backend
// caches results for 1h, so we mirror that with `staleTime`. Skipped while
// the term is under 2 chars — the backend would return [] anyway and we'd
// rather not generate cache entries for stray keystrokes.
export const useArtistSearch = (q) =>
  useQuery({
    queryKey: ['artist-search', q],
    queryFn: () => shadesApi.searchArtists(q),
    enabled: !!q && q.length >= 2,
    staleTime: 60 * 60 * 1000,
  });

export const useDeleteShade = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.deleteShade,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Shade removed');
    },
  });
};
