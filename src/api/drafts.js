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
};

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
