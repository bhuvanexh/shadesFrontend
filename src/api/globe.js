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
    placeholderData: (prev) => prev,
  });

export const useUserShadeAtPoint = ({ userId, shade }, options = {}) =>
  useQuery({
    queryKey: ['globe-user-shade', userId, shade],
    queryFn: () => globeApi.getUserShade({ userId, shade }),
    enabled: !!userId && !!shade,
    ...options,
  });
