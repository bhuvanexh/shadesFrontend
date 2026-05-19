import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';

export const connectionsApi = {
  listIncoming: () => axiosClient.get('/connections/incoming').then((r) => r.data),
  listOutgoing: () => axiosClient.get('/connections/outgoing').then((r) => r.data),
  send: ({ toUserId, note }) =>
    axiosClient.post('/connections', { toUserId, note }).then((r) => r.data),
  accept: (id) => axiosClient.post(`/connections/${id}/accept`).then((r) => r.data),
  decline: (id) => axiosClient.post(`/connections/${id}/decline`).then((r) => r.data),
  revoke: (id) => axiosClient.delete(`/connections/${id}`).then((r) => r.data),
};

export const useIncomingConnections = (options = {}) =>
  useQuery({
    queryKey: ['connections', 'incoming'],
    queryFn: connectionsApi.listIncoming,
    ...options,
  });

export const useOutgoingConnections = (options = {}) =>
  useQuery({
    queryKey: ['connections', 'outgoing'],
    queryFn: connectionsApi.listOutgoing,
    ...options,
  });

const invalidateConnections = (qc) => {
  qc.invalidateQueries({ queryKey: ['connections', 'incoming'] });
  qc.invalidateQueries({ queryKey: ['connections', 'outgoing'] });
};

export const useSendConnection = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: connectionsApi.send,
    onSuccess: () => {
      invalidateConnections(qc);
      toast.success('Request sent');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not send request');
    },
  });
};

export const useAcceptConnection = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: connectionsApi.accept,
    onSuccess: () => {
      invalidateConnections(qc);
      qc.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Connected');
    },
  });
};

export const useDeclineConnection = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: connectionsApi.decline,
    onSuccess: () => invalidateConnections(qc),
  });
};

export const useRevokeConnection = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: connectionsApi.revoke,
    onSuccess: () => {
      invalidateConnections(qc);
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};
