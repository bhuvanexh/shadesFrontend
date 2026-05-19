import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';

export const moderationApi = {
  block: (userId) => axiosClient.post(`/moderation/block/${userId}`).then((r) => r.data),
  unblock: (userId) => axiosClient.delete(`/moderation/block/${userId}`).then((r) => r.data),
  listBlocked: () => axiosClient.get('/moderation/blocked').then((r) => r.data),
  report: ({ targetType, targetId, reason }) =>
    axiosClient
      .post('/moderation/reports', { targetType, targetId, reason })
      .then((r) => r.data),
};

export const useBlockedList = (options = {}) =>
  useQuery({
    queryKey: ['blocked'],
    queryFn: moderationApi.listBlocked,
    ...options,
  });

export const useBlock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: moderationApi.block,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['blocked'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      qc.invalidateQueries({ queryKey: ['public-profile'] });
      toast.success('User blocked');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not block user');
    },
  });
};

export const useUnblock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: moderationApi.unblock,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['blocked'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      toast.success('User unblocked');
    },
  });
};

export const useReport = () =>
  useMutation({
    mutationFn: moderationApi.report,
    onSuccess: () => toast.success('Report sent'),
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not file report');
    },
  });
