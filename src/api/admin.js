import axiosClient from '../redux/axiosClient';

// The admin console's own API (spec §14): launch board, moderation, charts, audit log.
// Every rule is enforced on the server; these screens only call it.
export const adminApi = {
  board: ({ demo = false } = {}) =>
    axiosClient.get('/admin/board', { params: demo ? { demo: 1 } : {} }).then((r) => r.data),

  users: (params) => axiosClient.get('/admin/users', { params }).then((r) => r.data),
  ban: (id, reason) => axiosClient.post(`/admin/users/${id}/ban`, { reason }).then((r) => r.data),
  unban: (id) => axiosClient.delete(`/admin/users/${id}/ban`).then((r) => r.data),
  rename: (id, username) =>
    axiosClient.post(`/admin/users/${id}/rename`, { username }).then((r) => r.data),

  reports: (params) => axiosClient.get('/admin/reports', { params }).then((r) => r.data),
  setReport: (id, status) =>
    axiosClient.patch(`/admin/reports/${id}`, { status }).then((r) => r.data),

  audit: (params) => axiosClient.get('/admin/audit', { params }).then((r) => r.data),

  chartOptions: () => axiosClient.get('/admin/charts').then((r) => r.data),
  /** → Blob (PNG). The image needs the admin's token, so it's fetched rather than linked. */
  chart: (kind, params) =>
    axiosClient.get(`/admin/charts/${kind}.png`, { params, responseType: 'blob' }),

  // Base chat moderation lives with Base (spec §12).
  baseReported: () => axiosClient.get('/base/reports').then((r) => r.data),
};

export const errorText = (err, fallback = 'That didn’t work') =>
  err?.response?.data?.message || (navigator.onLine === false ? 'You’re offline' : fallback);
