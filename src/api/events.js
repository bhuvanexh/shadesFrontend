import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

export const eventsApi = {
  list: () => axiosClient.get('/events').then((r) => r.data),
  types: () => axiosClient.get('/events/types').then((r) => r.data),
  create: (event) => axiosClient.post('/events/admin/events', event).then((r) => r.data),
  update: (id, event) => axiosClient.patch(`/events/admin/events/${id}`, event).then((r) => r.data),
  cancel: (id) => axiosClient.delete(`/events/admin/events/${id}`).then((r) => r.data),
  createType: (type) => axiosClient.post('/events/admin/types', type).then((r) => r.data),
  updateType: (id, type) =>
    axiosClient.patch(`/events/admin/types/${id}`, type).then((r) => r.data),
  interested: (id) => axiosClient.get(`/events/${id}/people`).then((r) => r.data),
  toggleInterest: (id) => axiosClient.post(`/events/${id}/interest`).then((r) => r.data),
  toggleSave: (id) => axiosClient.post(`/events/${id}/save`).then((r) => r.data),
  saved: () => axiosClient.get('/events/saved/mine').then((r) => r.data),
};

export const usePublicEvents = () =>
  useQuery({ queryKey: ['events', 'today'], queryFn: eventsApi.list, refetchInterval: 60_000 });
export const useEventTypes = () =>
  useQuery({ queryKey: ['event-types'], queryFn: eventsApi.types, staleTime: 60_000 });
