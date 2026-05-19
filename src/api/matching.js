import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';

export const matchingApi = {
  getUsage: () => axiosClient.get('/matching/usage').then((r) => r.data),
  runMatch: (shadeId) => axiosClient.post(`/matching/${shadeId}`).then((r) => r.data),
};

export const useMatchingUsage = (options = {}) =>
  useQuery({
    queryKey: ['matching-usage'],
    queryFn: matchingApi.getUsage,
    ...options,
  });

export const useRunMatch = (shadeId) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => matchingApi.runMatch(shadeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['matching-usage'] });
    },
    onError: (err) => {
      const status = err?.response?.status;
      if (status !== 429) {
        toast.error(err?.response?.data?.message || 'Could not run match');
      }
    },
  });
};
