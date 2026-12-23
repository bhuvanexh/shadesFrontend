import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';
import track, { EVENTS } from '../analytics/track';

// Events (spec §7.4, §13, §14). Public list items are occurrences: `_id` is the event id, or
// '<eventId>_<YYYYMMDD>' for one date of a weekly event.
export const eventsApi = {
  list: (params = {}) => axiosClient.get('/events', { params }).then((r) => r.data),
  get: (key) => axiosClient.get(`/events/${encodeURIComponent(key)}`).then((r) => r.data),
  types: () => axiosClient.get('/events/types').then((r) => r.data),
  interested: (id) => axiosClient.get(`/events/${id}/people`).then((r) => r.data),
  toggleInterest: (id) => axiosClient.post(`/events/${id}/interest`).then((r) => r.data),
  toggleSave: (id) => axiosClient.post(`/events/${id}/save`).then((r) => r.data),
  toggleSolo: (id) => axiosClient.post(`/events/${encodeURIComponent(id)}/solo`).then((r) => r.data),
  soloCrew: (id) => axiosClient.get(`/events/${encodeURIComponent(id)}/solo`).then((r) => r.data),
  saved: () => axiosClient.get('/events/saved/mine').then((r) => r.data),

  // Submissions (Google users, behind eventSubmissions)
  submit: (body) =>
    axiosClient.post('/events/submissions', body).then((r) => {
      track(EVENTS.SUBMISSION_SENT);
      return r.data;
    }),
  mySubmissions: () => axiosClient.get('/events/submissions/mine').then((r) => r.data),

  // Admin
  adminTypes: () => axiosClient.get('/events/admin/types').then((r) => r.data),
  createType: (type) => axiosClient.post('/events/admin/types', type).then((r) => r.data),
  updateType: (id, type) =>
    axiosClient.patch(`/events/admin/types/${id}`, type).then((r) => r.data),
  adminList: (params) => axiosClient.get('/events/admin/events', { params }).then((r) => r.data),
  adminGet: (id) => axiosClient.get(`/events/admin/events/${id}`).then((r) => r.data),
  create: (event) => axiosClient.post('/events/admin/events', event).then((r) => r.data),
  update: (id, event) => axiosClient.patch(`/events/admin/events/${id}`, event).then((r) => r.data),
  publish: (id) => axiosClient.post(`/events/admin/events/${id}/publish`).then((r) => r.data),
  cancel: (id) => axiosClient.post(`/events/admin/events/${id}/cancel`).then((r) => r.data),
  cancelDate: (id, date) =>
    axiosClient.post(`/events/admin/events/${id}/exceptions`, { date }).then((r) => r.data),
  restoreDate: (id, date) =>
    axiosClient.delete(`/events/admin/events/${id}/exceptions/${date}`).then((r) => r.data),
  duplicates: (id) => axiosClient.get(`/events/admin/events/${id}/duplicates`).then((r) => r.data),
  queue: () => axiosClient.get('/events/admin/queue').then((r) => r.data),
  approve: (id, body = {}) =>
    axiosClient.post(`/events/admin/events/${id}/approve`, body).then((r) => r.data),
  reject: (id, reason) =>
    axiosClient.post(`/events/admin/events/${id}/reject`, { reason }).then((r) => r.data),
};

export const venuesApi = {
  search: (q) => axiosClient.get('/venues/search', { params: { q } }).then((r) => r.data),
  reverse: ({ lng, lat }) =>
    axiosClient.get('/venues/reverse', { params: { lng, lat } }).then((r) => r.data),
  // A pasted Google Maps link → { lng, lat, name, area, areaKey } (Phase 14).
  // A slow short link must not keep the Use button busy for long: 12 s, then a plain error.
  link: (url) => axiosClient.post('/venues/link', { url }, { timeout: 12_000 }).then((r) => r.data),
  list: (params) => axiosClient.get('/venues', { params }).then((r) => r.data),
  create: (body) => axiosClient.post('/venues', body).then((r) => r.data),
  update: (id, body) => axiosClient.patch(`/venues/${id}`, body).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/venues/${id}`).then((r) => r.data),
};

/** Occurrences in a window ('upcoming' | 'today' | 'tomorrow' | 'weekend' | 'week'), refreshed every minute. */
export const useEvents = (window = 'upcoming') =>
  useQuery({
    queryKey: ['events', window],
    queryFn: () => eventsApi.list({ window }),
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  });

/** One occurrence by key, for deep links outside the current window. */
export const useEvent = (key, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['event', key],
    queryFn: () => eventsApi.get(key),
    enabled: Boolean(key) && enabled,
    retry: false,
    staleTime: 30_000,
  });

export const useEventTypes = () =>
  useQuery({ queryKey: ['event-types'], queryFn: eventsApi.types, staleTime: 60_000 });
