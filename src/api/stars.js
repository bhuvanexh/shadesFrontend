import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import axiosClient from '../redux/axiosClient';
import { deviceId } from '../utils/deviceId';

// Shooting stars (Phase 43, spec §7.6): messages to Delhi crossing the night sky. No account needed;
// the browser's random device id goes with every call (X-Shades-Device).
const withDevice = () => ({ headers: { 'X-Shades-Device': deviceId() } });

export const starsApi = {
  sky: () => axiosClient.get('/stars/sky', withDevice()).then((r) => r.data),
  get: (id) => axiosClient.get(`/stars/${id}`, withDevice()).then((r) => r.data),
  mine: () => axiosClient.get('/stars/mine', withDevice()).then((r) => r.data),
  caught: () => axiosClient.get('/stars/caught', withDevice()).then((r) => r.data),
  search: (kind, q) =>
    axiosClient.get('/stars/search', { params: { kind, q } }).then((r) => r.data),
  send: (body) => axiosClient.post('/stars', body, withDevice()).then((r) => r.data),
  catch: (id) => axiosClient.post(`/stars/${id}/catch`, {}, withDevice()).then((r) => r.data),
  report: (id) => axiosClient.post(`/stars/${id}/report`, {}, withDevice()).then((r) => r.data),
  adminAll: (params) => axiosClient.get('/stars/admin/all', { params }).then((r) => r.data),
  adminHide: (id, hidden) =>
    axiosClient.post(`/stars/admin/${id}/hidden`, { hidden }).then((r) => r.data),
};

/** Tonight's sky for this phone: up to 20 star ids (words arrive on a catch). */
export const useSky = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['stars', 'sky'],
    queryFn: starsApi.sky,
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const useMyStars = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ['stars', 'mine'], queryFn: starsApi.mine, enabled, staleTime: 30_000 });

export const useCaughtStars = () => {
  const viewerId = useSelector((state) => state.auth.user?._id || 'visitor');
  return useQuery({
    queryKey: ['stars', 'caught', viewerId],
    queryFn: starsApi.caught,
    staleTime: 30_000,
  });
};
export const useStarSearch = (kind, q) =>
  useQuery({
    queryKey: ['stars', 'search', kind, q],
    queryFn: () => starsApi.search(kind, q),
    enabled: Boolean(kind && q.trim().length >= 2),
    staleTime: 60_000,
  });
export const useCatchStar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: starsApi.catch,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stars', 'caught'] }),
  });
};

export const useSendStar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: starsApi.send,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stars', 'mine'] }),
  });
};

export const useReportStar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: starsApi.report,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stars', 'caught'] }),
  });
};

const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
/** The public share image of a live star. */
export const starImageUrl = (id) => `${API}/cards/star/${id}.png`;
