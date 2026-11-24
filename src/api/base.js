import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';
import track, { EVENTS } from '../analytics/track';

// Base chat (spec §12). Reading is public; posting needs an account; the server enforces every rule.
export const baseApi = {
  page: (before) =>
    axiosClient.get('/base/messages', { params: before ? { before } : {} }).then((r) => r.data),
  state: () => axiosClient.get('/base/state').then((r) => r.data),
  latest: () => axiosClient.get('/base/latest').then((r) => r.data),
  post: (text) =>
    axiosClient.post('/base/messages', { text }).then((r) => {
      track(EVENTS.CHAT_MESSAGE_SENT, { room: 'base' });
      return r.data;
    }),
  report: (id, reason) =>
    axiosClient.post(`/base/messages/${id}/report`, { reason }).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/base/messages/${id}`).then((r) => r.data),
  mute: (userId, duration) =>
    axiosClient.post(`/base/mute/${userId}`, { duration }).then((r) => r.data),
  settings: (slowMode) => axiosClient.put('/base/settings', { slowMode }).then((r) => r.data),
};

export const BASE_KEY = ['base', 'messages'];

/**
 * History pages, newest first. Visitors refresh the newest page every 15 s while the panel is
 * open and the tab visible (DECISIONS, Phase 7); signed-in people get live messages over the socket.
 */
export const useBaseMessages = ({ live, enabled = true }) =>
  useInfiniteQuery({
    queryKey: BASE_KEY,
    queryFn: ({ pageParam }) => baseApi.page(pageParam),
    initialPageParam: null,
    getNextPageParam: (last) =>
      last.hasMore && last.items.length ? last.items[last.items.length - 1].createdAt : undefined,
    refetchInterval: live ? false : 15_000,
    refetchIntervalInBackground: false,
    enabled,
  });

export const useBaseState = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ['base', 'state'], queryFn: baseApi.state, enabled, staleTime: 30_000 });

/** Newest message time, for the unread dot (cached server-side; polled every 60 s). */
export const useBaseLatest = ({ enabled = true } = {}) =>
  useQuery({
    queryKey: ['base', 'latest'],
    queryFn: baseApi.latest,
    enabled,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

/** Put a message at the top of the newest page (dedupes by id). */
export const addMessage = (qc, message) =>
  qc.setQueryData(BASE_KEY, (old) => {
    if (!old) return old;
    if (old.pages.some((p) => p.items.some((m) => m._id === message._id))) return old;
    const [first, ...rest] = old.pages;
    return { ...old, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
  });

export const removeMessage = (qc, id) =>
  qc.setQueryData(BASE_KEY, (old) =>
    old
      ? {
          ...old,
          pages: old.pages.map((p) => ({ ...p, items: p.items.filter((m) => m._id !== id) })),
        }
      : old,
  );

export const usePostMessage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: baseApi.post,
    onSuccess: (message) => addMessage(qc, message),
  });
};

// Last time this browser looked at Base, for the unread dot.
const SEEN_KEY = 'shades_base_seen_at';
export const getSeenAt = () => {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
};
export const markSeen = (iso = new Date().toISOString()) => {
  try {
    localStorage.setItem(SEEN_KEY, iso);
  } catch {
    /* optional */
  }
};
