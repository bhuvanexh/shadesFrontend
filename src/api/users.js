import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';
import { updateUser } from '../redux/slices/authSlice';

export const usersApi = {
  me: () => axiosClient.get('/users/me').then((r) => r.data),
  updateMe: (body) => axiosClient.patch('/users/me', body).then((r) => r.data),
  // Only ever a cell id. Raw coordinates must never be sent (spec §4.5).
  setLocation: (h3Cell) => axiosClient.put('/users/me/location', { h3Cell }).then((r) => r.data),
  clearLocation: () => axiosClient.delete('/users/me/location').then((r) => r.data),
  usernameAvailable: (u) =>
    axiosClient.get('/users/username-available', { params: { u } }).then((r) => r.data),
  publicProfile: (username) => axiosClient.get(`/users/${username}`).then((r) => r.data),
  deleteMe: () => axiosClient.delete('/users/me').then((r) => r.data),
};

export const useMe = (options = {}) =>
  useQuery({
    queryKey: ['me'],
    queryFn: usersApi.me,
    ...options,
  });

const useMeMutation = (mutationFn, successMessage) => {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      dispatch(updateUser(user));
      qc.setQueryData(['me'], user);
      if (successMessage) toast.success(successMessage);
    },
  });
};

export const useUpdateMe = () => useMeMutation(usersApi.updateMe, 'Saved. All interlinked');
export const useSetLocation = () => useMeMutation(usersApi.setLocation, 'Location interlinked');
export const useClearLocation = () => useMeMutation(usersApi.clearLocation, 'Location removed');

export const usePublicProfile = (username, options = {}) =>
  useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => usersApi.publicProfile(username),
    enabled: !!username,
    ...options,
  });

export const useDeleteMe = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.deleteMe,
    onSuccess: () => qc.clear(),
  });
};
