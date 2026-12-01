import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';
import { decodeAreas } from '../places/areas';

// Our Delhi NCR areas (Phase 14). Fetched once and searched on the device: picking a location
// sends only a cell id and the area's key, never coordinates or what was typed (spec §4.5).
export const areasApi = {
  list: () => axiosClient.get('/areas').then((r) => r.data),
};

export const useAreas = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['areas'],
    queryFn: async () => {
      const data = await areasApi.list();
      // An empty list is never right: fail (and retry) rather than cache it for a day.
      if (!data.areas?.length) throw new Error('The areas list came back empty');
      return { areas: decodeAreas(data.areas), attribution: data.attribution };
    },
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled,
  });
