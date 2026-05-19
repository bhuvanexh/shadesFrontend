import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import axiosClient from '../redux/axiosClient';

export const messagingApi = {
  listConversations: () => axiosClient.get('/conversations').then((r) => r.data),
  listMessages: ({ conversationId, before, limit }) =>
    axiosClient
      .get(`/conversations/${conversationId}/messages`, { params: { before, limit } })
      .then((r) => r.data),
  send: ({ conversationId, body }) =>
    axiosClient
      .post(`/conversations/${conversationId}/messages`, { body })
      .then((r) => r.data),
};

export const useConversations = (options = {}) =>
  useQuery({
    queryKey: ['conversations'],
    queryFn: messagingApi.listConversations,
    refetchInterval: 15000,
    ...options,
  });

export const useMessages = (conversationId, options = {}) =>
  useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messagingApi.listMessages({ conversationId }),
    enabled: !!conversationId,
    refetchInterval: 10000,
    ...options,
  });

export const useSendMessage = (conversationId) => {
  const qc = useQueryClient();
  const selfId = useSelector((s) => s.auth.user?._id);
  return useMutation({
    mutationFn: (body) => messagingApi.send({ conversationId, body }),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ['messages', conversationId] });
      const previous = qc.getQueryData(['messages', conversationId]);
      const optimistic = {
        _id: `temp-${Date.now()}`,
        body,
        senderId: selfId,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      qc.setQueryData(['messages', conversationId], (old) => {
        if (!old) return { items: [optimistic], hasMore: false };
        return { ...old, items: [optimistic, ...(old.items || [])] };
      });
      return { previous };
    },
    onError: (_err, _body, ctx) => {
      if (ctx?.previous) qc.setQueryData(['messages', conversationId], ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['messages', conversationId] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};
