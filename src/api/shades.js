import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import axiosClient from '../redux/axiosClient';
import { updateUser } from '../redux/slices/authSlice';
import track, { EVENTS } from '../analytics/track';

// Shades v3 (spec §5): ranked lists of catalogue items.
export const shadesApi = {
  definitions: () => axiosClient.get('/shades').then((r) => r.data),
  mine: () => axiosClient.get('/users/me/shades').then((r) => r.data),
  /** lists: { <listId>: [{ provider, providerId } | { text }] } in rank order. */
  save: ({ shadeId, lists }) =>
    axiosClient.put(`/users/me/shades/${shadeId}`, { lists }).then((r) => r.data),
  remove: (shadeId) => axiosClient.delete(`/users/me/shades/${shadeId}`).then((r) => r.data),
  /** The welcome box after the first shade (Phase 36): shared pick, taste line, best matches. */
  welcome: (shadeId) => axiosClient.get(`/users/me/shades/${shadeId}/welcome`).then((r) => r.data),
  /** source: 'local' (our index, instant) | 'live' (MusicBrainz) | omitted (everything, in one go). */
  search: ({ kind, q, source }) =>
    axiosClient
      .get('/catalog/search', { params: { kind, q, ...(source && { source }) } })
      .then((r) => r.data),
  /** "Popular on Shades": the most picked, then most listened, items of a kind. */
  popular: ({ kind }) =>
    axiosClient.get('/catalog/popular', { params: { kind } }).then((r) => r.data),
};

export const useWelcome = (shadeId, options = {}) =>
  useQuery({
    queryKey: ['welcome', shadeId],
    queryFn: () => shadesApi.welcome(shadeId),
    staleTime: 60_000,
    retry: 1,
    ...options,
  });

export const useMyShades = (options = {}) =>
  useQuery({ queryKey: ['my-shades'], queryFn: shadesApi.mine, ...options });

/** Keep the session user's unlockedShades in step, so gates and onboarding see the change. */
const useSyncUnlocked = () => {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  return (shades) => {
    qc.setQueryData(['my-shades'], shades);
    dispatch(updateUser({ unlockedShades: shades.map((s) => s.shade) }));
    qc.invalidateQueries({ queryKey: ['me'] });
  };
};

export const useSaveShade = () => {
  const qc = useQueryClient();
  const sync = useSyncUnlocked();
  return useMutation({
    mutationFn: shadesApi.save,
    onSuccess: (saved) => {
      const current = qc.getQueryData(['my-shades']) || [];
      // First time this shade is filled (later saves are edits).
      if (!current.some((s) => s.shade === saved.shade))
        track(EVENTS.SHADE_FILLED, { shade: saved.shade });
      sync([...current.filter((s) => s.shade !== saved.shade), saved]);
    },
  });
};

export const useDeleteShade = () => {
  const qc = useQueryClient();
  const sync = useSyncUnlocked();
  return useMutation({
    mutationFn: shadesApi.remove,
    onSuccess: (_data, shadeId) => {
      const current = qc.getQueryData(['my-shades']) || [];
      sync(current.filter((s) => s.shade !== shadeId));
    },
  });
};
