import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

export const globeApi = {
  getClusters: ({ shade, zoom, bbox }) =>
    axiosClient
      .get('/globe', { params: { shade, zoom, bbox: Array.isArray(bbox) ? bbox.join(',') : bbox } })
      .then((r) => r.data),
  getUserShade: ({ userId, shade }) =>
    axiosClient.get(`/globe/user/${userId}`, { params: { shade } }).then((r) => r.data),
};

const bboxKey = (bbox) =>
  Array.isArray(bbox) ? bbox.map((n) => Math.round(n * 100) / 100).join(',') : bbox || '';

export const useClusters = ({ shade, zoom, bbox }) =>
  useQuery({
    queryKey: ['clusters', shade, zoom, bboxKey(bbox)],
    queryFn: () => globeApi.getClusters({ shade, zoom, bbox }),
    enabled: !!shade && Array.isArray(bbox) && bbox.length === 4,
    staleTime: 30 * 1000,
    // v5 canonical form. Renders the prior cluster set while the next viewport's
    // fetch is in flight so the globe never blanks mid-pan/zoom.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === shade ? previous : undefined,
    // Override the global default — a failed cluster fetch should NOT retry.
    // Retries here amplify congestion (the global rate limit kicks in) and
    // the next viewport change will re-issue anyway.
    retry: 0,
  });

export const useUserShadeAtPoint = ({ userId, shade }, options = {}) =>
  useQuery({
    queryKey: ['globe-user-shade', userId, shade],
    queryFn: () => globeApi.getUserShade({ userId, shade }),
    enabled: !!userId && !!shade,
    ...options,
  });
