import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

export const geoApi = {
  search: (q, proximity) =>
    axiosClient
      .get('/geo/search', {
        params: { q, proximity: proximity ? `${proximity[0]},${proximity[1]}` : undefined },
      })
      .then((r) => r.data),
  reverse: (lng, lat) =>
    axiosClient.get('/geo/reverse', { params: { lng, lat } }).then((r) => r.data),
};

// Forward-search autocomplete for the LocationPicker. Skipped below 2 chars
// (the backend would return [] anyway and we don't want stray-keystroke cache
// entries). 1-hour staleTime matches the backend Redis cache.
export const useGeoSearch = (q, proximity) =>
  useQuery({
    queryKey: ['geo-search', q, proximity?.join(',')],
    queryFn: () => geoApi.search(q, proximity),
    enabled: typeof q === 'string' && q.length >= 2,
    staleTime: 60 * 60 * 1000,
  });

// Reverse on every pin drop. Key is rounded to 3 decimals to match the
// backend's cache granularity — tiny pin nudges hit the same cache entry.
export const useGeoReverse = (lng, lat) =>
  useQuery({
    queryKey: [
      'geo-reverse',
      lng != null ? lng.toFixed(3) : null,
      lat != null ? lat.toFixed(3) : null,
    ],
    queryFn: () => geoApi.reverse(lng, lat),
    enabled: Number.isFinite(lng) && Number.isFinite(lat),
    staleTime: 24 * 60 * 60 * 1000,
  });
