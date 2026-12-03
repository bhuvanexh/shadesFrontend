import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

// AI event drafts and AI providers (Phase 31). Admin only; the server checks the role.
// Reading a post can take a while (the AI, then a fallback provider): longer timeout.
const AI_TIMEOUT = 150_000;

export const draftsApi = {
  counts: () => axiosClient.get('/admin/drafts/counts').then((r) => r.data),
  list: (params) => axiosClient.get('/admin/drafts', { params }).then((r) => r.data),
  get: (id) => axiosClient.get(`/admin/drafts/${id}`).then((r) => r.data),
  posts: (params) => axiosClient.get('/admin/drafts/posts', { params }).then((r) => r.data),
  fromPost: (body) =>
    axiosClient.post('/admin/drafts/from-post', body, { timeout: AI_TIMEOUT }).then((r) => r.data),
  rerun: (postId, body = {}) =>
    axiosClient
      .post(`/admin/drafts/posts/${postId}/rerun`, body, { timeout: AI_TIMEOUT })
      .then((r) => r.data),
  update: (id, fields) => axiosClient.patch(`/admin/drafts/${id}`, fields).then((r) => r.data),
  reject: (id, body) => axiosClient.post(`/admin/drafts/${id}/reject`, body).then((r) => r.data),
  restore: (id) => axiosClient.post(`/admin/drafts/${id}/restore`).then((r) => r.data),
  publish: (id, event) => axiosClient.post(`/admin/drafts/${id}/publish`, event).then((r) => r.data),
  refreshMedia: (postId) =>
    axiosClient.post(`/admin/drafts/posts/${postId}/refresh-media`).then((r) => r.data),
};

// Instagram connection and watching (Phase 32).
export const instagramApi = {
  status: () => axiosClient.get('/admin/instagram/status').then((r) => r.data),
  connect: (body) =>
    axiosClient.put('/admin/instagram/connection', body, { timeout: 60_000 }).then((r) => r.data),
  disconnect: () => axiosClient.delete('/admin/instagram/connection').then((r) => r.data),
  test: () => axiosClient.post('/admin/instagram/test').then((r) => r.data),
  checkAll: () => axiosClient.post('/admin/instagram/check-all').then((r) => r.data),
  scan: (groupId) => axiosClient.post(`/admin/instagram/groups/${groupId}/scan`).then((r) => r.data),
};

// Group drafts from Instagram and "Groups you might add" (Phase 33).
export const groupDraftsApi = {
  list: (status = 'open') =>
    axiosClient.get('/admin/group-drafts', { params: { status } }).then((r) => r.data),
  draft: (handle) =>
    axiosClient.post('/admin/group-drafts', { handle }, { timeout: 150_000 }).then((r) => r.data),
  update: (id, fields) => axiosClient.patch(`/admin/group-drafts/${id}`, fields).then((r) => r.data),
  reject: (id, note = '') =>
    axiosClient.post(`/admin/group-drafts/${id}/reject`, { note }).then((r) => r.data),
  create: (id, fields) =>
    axiosClient.post(`/admin/group-drafts/${id}/create`, fields).then((r) => r.data),
  suggestions: () => axiosClient.get('/admin/group-drafts/suggestions').then((r) => r.data),
  ignore: (handle) =>
    axiosClient
      .post(`/admin/group-drafts/suggestions/${encodeURIComponent(handle)}/ignore`)
      .then((r) => r.data),
};

export const useInstagramStatus = () =>
  useQuery({ queryKey: ['admin', 'instagram'], queryFn: instagramApi.status });

export const aiApi = {
  status: () => axiosClient.get('/admin/ai/status').then((r) => r.data),
  providers: () => axiosClient.get('/admin/ai/providers').then((r) => r.data),
  create: (body) => axiosClient.post('/admin/ai/providers', body).then((r) => r.data),
  update: (id, body) => axiosClient.patch(`/admin/ai/providers/${id}`, body).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/admin/ai/providers/${id}`).then((r) => r.data),
  order: (ids) => axiosClient.post('/admin/ai/providers/order', { ids }).then((r) => r.data),
  test: (id) =>
    axiosClient.post(`/admin/ai/providers/${id}/test`, {}, { timeout: 90_000 }).then((r) => r.data),
  usage: (days = 7) => axiosClient.get('/admin/ai/usage', { params: { days } }).then((r) => r.data),
};

export const useDraftCounts = () =>
  useQuery({ queryKey: ['admin', 'drafts', 'counts'], queryFn: draftsApi.counts });

export const useAiProviders = () =>
  useQuery({ queryKey: ['admin', 'ai', 'providers'], queryFn: aiApi.providers });
