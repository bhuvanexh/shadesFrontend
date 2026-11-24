import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';
import track, { EVENTS } from '../analytics/track';

// Fist bumps (spec §9). The server enforces every rule (Google only, limits, blocks, expiry);
// the UI just shows the right state and the server's message when something is refused.
export const fistBumpsApi = {
  send: ({ toUserId, note }) =>
    axiosClient.post('/fistbumps', { toUserId, note }).then((r) => {
      track(EVENTS.FIST_BUMP_SENT);
      return r.data;
    }),
  incoming: () => axiosClient.get('/fistbumps/incoming').then((r) => r.data),
  outgoing: () => axiosClient.get('/fistbumps/outgoing').then((r) => r.data),
  accept: (id) =>
    axiosClient.post(`/fistbumps/${id}/accept`).then((r) => {
      track(EVENTS.FIST_BUMP_ACCEPTED);
      return r.data;
    }),
  withdraw: (id) => axiosClient.delete(`/fistbumps/${id}`).then((r) => r.data),
  connections: () => axiosClient.get('/connections').then((r) => r.data),
  removeConnection: (userId) => axiosClient.delete(`/connections/${userId}`).then((r) => r.data),
};

export const BUMP_KEYS = [['fistbumps'], ['connections'], ['public-profile'], ['notifications']];

const useInvalidatingMutation = (mutationFn) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => BUMP_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  });
};

export const useIncomingBumps = (options = {}) =>
  useQuery({ queryKey: ['fistbumps', 'incoming'], queryFn: fistBumpsApi.incoming, ...options });
export const useOutgoingBumps = (options = {}) =>
  useQuery({ queryKey: ['fistbumps', 'outgoing'], queryFn: fistBumpsApi.outgoing, ...options });
export const useConnections = (options = {}) =>
  useQuery({ queryKey: ['connections'], queryFn: fistBumpsApi.connections, ...options });

export const useSendBump = () => useInvalidatingMutation(fistBumpsApi.send);
export const useAcceptBump = () => useInvalidatingMutation(fistBumpsApi.accept);
export const useWithdrawBump = () => useInvalidatingMutation(fistBumpsApi.withdraw);
export const useRemoveConnection = () => useInvalidatingMutation(fistBumpsApi.removeConnection);

/** The server's message for a refused bump, e.g. limits or "guest dot". */
export const bumpError = (err, fallback = 'Couldn’t send the fist bump. Try again.') =>
  err?.response?.data?.message || fallback;
export const bumpErrorCode = (err) => err?.response?.data?.code || null;
