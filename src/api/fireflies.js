import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';
import { deviceId } from '../utils/deviceId';

// Fireflies (Phase 41, spec §7.6): recommendations drifting over the map. No account needed; the
// browser's random device id goes with every call (X-Shades-Device).
const withDevice = () => ({ headers: { 'X-Shades-Device': deviceId() } });

export const firefliesApi = {
  sky: () => axiosClient.get('/fireflies').then((r) => r.data),
  get: (id) => axiosClient.get(`/fireflies/${id}`, withDevice()).then((r) => r.data),
  mine: () => axiosClient.get('/fireflies/mine', withDevice()).then((r) => r.data),
  release: (body) => axiosClient.post('/fireflies', body, withDevice()).then((r) => r.data),
  catch: (id) => axiosClient.post(`/fireflies/${id}/catch`, {}, withDevice()).then((r) => r.data),
  flyOn: (id) => axiosClient.post(`/fireflies/${id}/fly-on`, {}, withDevice()).then((r) => r.data),
  report: (id) => axiosClient.post(`/fireflies/${id}/report`, {}, withDevice()).then((r) => r.data),
  adminAll: (params) => axiosClient.get('/fireflies/admin/all', { params }).then((r) => r.data),
  adminHide: (id, hidden) =>
    axiosClient.post(`/fireflies/admin/${id}/hidden`, { hidden }).then((r) => r.data),
};

/** The sky over the map: refreshed every 2 minutes (they move about 1 km an hour). */
export const useFireflySky = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['fireflies', 'sky'],
    queryFn: firefliesApi.sky,
    enabled,
    staleTime: 60_000,
    refetchInterval: 120_000,
    refetchIntervalInBackground: false,
  });

export const useFirefly = (id) =>
  useQuery({
    queryKey: ['fireflies', 'one', id],
    queryFn: () => firefliesApi.get(id),
    enabled: Boolean(id),
    retry: false,
  });

export const useMyFireflies = () =>
  useQuery({ queryKey: ['fireflies', 'mine'], queryFn: firefliesApi.mine, staleTime: 30_000 });

/** A change to one firefly: the answer is its fresh postcard. */
export const useFireflyAction = (fn) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (card) => {
      if (card?.id) qc.setQueryData(['fireflies', 'one', card.id], card);
      else qc.invalidateQueries({ queryKey: ['fireflies', 'one'] });
      qc.invalidateQueries({ queryKey: ['fireflies', 'sky'] });
      qc.invalidateQueries({ queryKey: ['fireflies', 'mine'] });
    },
  });
};
