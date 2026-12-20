import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

// Rewind, India year by year (Phase 40, spec §11.5). Public reads need no account; the admin
// review lives under /rewind/admin.
const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

export const rewindApi = {
  years: () => axiosClient.get('/rewind/years').then((r) => r.data),
  year: (year) => axiosClient.get(`/rewind/${year}`).then((r) => r.data),
  life: (born) => axiosClient.get('/rewind/life', { params: { born } }).then((r) => r.data),
  prices: () => axiosClient.get('/rewind/prices').then((r) => r.data),

  adminSummary: () => axiosClient.get('/rewind/admin/summary').then((r) => r.data),
  adminCards: (params) => axiosClient.get('/rewind/admin/cards', { params }).then((r) => r.data),
  updateCard: (id, body) =>
    axiosClient.patch(`/rewind/admin/cards/${id}`, body).then((r) => r.data),
  setCardStatus: (id, status) =>
    axiosClient.post(`/rewind/admin/cards/${id}/status`, { status }).then((r) => r.data),
  // Phase 44: a card's animated template and image; Commons / GIPHY search for the picker.
  updateVisual: (id, body) =>
    axiosClient.patch(`/rewind/admin/cards/${id}/visual`, body).then((r) => r.data),
  searchMedia: (provider, q) =>
    axiosClient.get(`/rewind/admin/media/${provider}`, { params: { q } }).then((r) => r.data),
  setCardMatch: (id, body) =>
    axiosClient.post(`/rewind/admin/cards/${id}/match`, body).then((r) => r.data),
  approveHigh: (year) =>
    axiosClient.post(`/rewind/admin/years/${year}/approve-high`).then((r) => r.data),
  reorder: (year, ids) =>
    axiosClient.post('/rewind/admin/reorder', { year, ids }).then((r) => r.data),
  adminPrices: () => axiosClient.get('/rewind/admin/prices').then((r) => r.data),
  updatePrice: (id, body) =>
    axiosClient.patch(`/rewind/admin/prices/${id}`, body).then((r) => r.data),
  setPriceStatus: (id, status) =>
    axiosClient.post(`/rewind/admin/prices/${id}/status`, { status }).then((r) => r.data),
  approveHighPrices: () =>
    axiosClient.post('/rewind/admin/prices/approve-high').then((r) => r.data),
};

/** Public story-sized share images. */
export const rewindCardImageUrl = (cardId) => `${API}/cards/rewind/card/${cardId}.png`;
export const rewindLifeImageUrl = (born) => `${API}/cards/rewind/life/${born}.png`;

const STALE = 5 * 60_000;
export const useRewindYears = (options = {}) =>
  useQuery({
    queryKey: ['rewind', 'years'],
    queryFn: rewindApi.years,
    staleTime: STALE,
    ...options,
  });
export const useRewindYear = (year) =>
  useQuery({
    queryKey: ['rewind', 'year', year],
    queryFn: () => rewindApi.year(year),
    enabled: Number.isInteger(year),
    staleTime: STALE,
    retry: false,
  });
export const useRewindLife = (born) =>
  useQuery({
    queryKey: ['rewind', 'life', born],
    queryFn: () => rewindApi.life(born),
    enabled: Number.isInteger(born),
    staleTime: STALE,
    retry: false,
  });
export const useRewindPrices = (options = {}) =>
  useQuery({
    queryKey: ['rewind', 'prices'],
    queryFn: rewindApi.prices,
    staleTime: STALE,
    ...options,
  });

// ---------- Admin ----------

export const useRewindAdminSummary = () =>
  useQuery({ queryKey: ['rewind-admin', 'summary'], queryFn: rewindApi.adminSummary });
export const useRewindAdminCards = (params) =>
  useQuery({
    queryKey: ['rewind-admin', 'cards', params],
    queryFn: () => rewindApi.adminCards(params),
    enabled: Boolean(params.year),
  });
export const useRewindAdminPrices = (enabled = true) =>
  useQuery({ queryKey: ['rewind-admin', 'prices'], queryFn: rewindApi.adminPrices, enabled });

/** Any admin change: refresh the admin lists and the public reads. */
export const useRewindAdminMutation = (fn) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rewind-admin'] });
      qc.invalidateQueries({ queryKey: ['rewind'] });
    },
  });
};
