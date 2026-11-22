import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

// Matching (spec §6). Only viewers who can open full profiles get scores; the server enforces it.
export const matchApi = {
  get: (userId) => axiosClient.get(`/match/${userId}`).then((r) => r.data),
  priorities: (ids) => axiosClient.post('/match/priorities', { ids }).then((r) => r.data),
};

export const useMatch = (userId, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['match', userId],
    queryFn: () => matchApi.get(userId),
    enabled: Boolean(userId) && enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });

/** "*Paris, Texas*" → [{ text: 'Paris, Texas', em: true }] for rendering reason sentences. */
export const reasonParts = (sentence) =>
  String(sentence)
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('*') && part.endsWith('*')
        ? { text: part.slice(1, -1), em: true }
        : { text: part, em: false },
    );
