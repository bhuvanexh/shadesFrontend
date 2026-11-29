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

  // The music index (spec §5.5, §14): counts and jobs, typed items waiting for a match, boosts.
  catalogStatus: () => axiosClient.get('/admin/catalog/status').then((r) => r.data),
  catalogReviews: (params) =>
    axiosClient.get('/admin/catalog/reviews', { params }).then((r) => r.data),
  catalogMerge: (id, candidateId) =>
    axiosClient.post(`/admin/catalog/reviews/${id}/merge`, { candidateId }).then((r) => r.data),
  catalogDismiss: (id) =>
    axiosClient.post(`/admin/catalog/reviews/${id}/dismiss`).then((r) => r.data),
  catalogUndo: (id) => axiosClient.post(`/admin/catalog/reviews/${id}/undo`).then((r) => r.data),
  catalogItems: ({ kind, q }) =>
    axiosClient.get('/admin/catalog/items', { params: { kind, q } }).then((r) => r.data),
  catalogBoost: (id, boost) =>
    axiosClient.patch(`/admin/catalog/items/${id}`, { boost }).then((r) => r.data),
  catalogAdd: ({ ref, kind }) =>
    axiosClient.post('/admin/catalog/index', { ref, ...(kind && { kind }) }).then((r) => r.data),
  // Add by name (Phase 12d): what every source has for a name, then add the chosen result.
  catalogLookup: ({ kind, q }) =>
    axiosClient.get('/admin/catalog/lookup', { params: { kind, q } }).then((r) => r.data),
  catalogAddByName: (body) =>
    axiosClient.post('/admin/catalog/add-by-name', body).then((r) => r.data),
  catalogRunJob: (job) => axiosClient.post(`/admin/catalog/jobs/${job}`).then((r) => r.data),

  chartOptions: () => axiosClient.get('/admin/charts').then((r) => r.data),
  /** → Blob (PNG). The image needs the admin's token, so it's fetched rather than linked. */
  chart: (kind, params) =>
    axiosClient.get(`/admin/charts/${kind}.png`, { params, responseType: 'blob' }),

  // Base chat moderation lives with Base (spec §12).
  baseReported: () => axiosClient.get('/base/reports').then((r) => r.data),
};

export const errorText = (err, fallback = 'That didn’t work') =>
  err?.response?.data?.message || (navigator.onLine === false ? 'You’re offline' : fallback);
