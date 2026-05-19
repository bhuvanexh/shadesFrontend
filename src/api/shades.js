import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';

export const shadesApi = {
  listDefinitions: () => axiosClient.get('/shades').then((r) => r.data),
  getMyShades: () => axiosClient.get('/shades/me').then((r) => r.data),
  fillShade: ({ shadeId, data }) =>
    axiosClient.post(`/shades/${shadeId}/fill`, data).then((r) => r.data),
  fillFromLink: ({ shadeId, url }) =>
    axiosClient.post(`/shades/${shadeId}/fill-from-link`, { url }).then((r) => r.data),
  getAnalysisStatus: (shadeId) =>
    axiosClient.get(`/shades/${shadeId}/analysis-status`).then((r) => r.data),
  updateShade: ({ shadeId, data }) =>
    axiosClient.patch(`/shades/${shadeId}`, data).then((r) => r.data),
  deleteShade: (shadeId) =>
    axiosClient.delete(`/shades/${shadeId}`).then((r) => r.data),
};

export const useShadeDefinitions = () =>
  useQuery({
    queryKey: ['shade-definitions'],
    queryFn: shadesApi.listDefinitions,
    staleTime: Infinity,
  });

export const useMyShades = (options = {}) =>
  useQuery({
    queryKey: ['my-shades'],
    queryFn: shadesApi.getMyShades,
    ...options,
  });

export const useFillShade = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.fillShade,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      toast.success('Shade unlocked');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not save that shade');
    },
  });
};

export const useFillFromLink = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.fillFromLink,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      return data; // { jobId, status: 'pending' }
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not queue analysis');
    },
  });
};

export const useShadeAnalysisStatus = (shadeId, enabled = false) =>
  useQuery({
    queryKey: ['shade-analysis-status', shadeId],
    queryFn: () => shadesApi.getAnalysisStatus(shadeId),
    enabled: enabled && !!shadeId,
    refetchInterval: (query) =>
      query.state.data?.analysisStatus === 'pending' ||
      query.state.data?.analysisStatus === 'analyzing'
        ? 2000
        : false,
  });

export const useUpdateShade = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.updateShade,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      toast.success('Shade updated');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not update shade');
    },
  });
};

export const useDeleteShade = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shadesApi.deleteShade,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-shades'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Shade removed');
    },
  });
};
