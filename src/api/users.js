import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';
import { updateUser } from '../redux/slices/authSlice';

export const usersApi = {
  me: () => axiosClient.get('/users/me').then((r) => r.data),
  updateMe: (body) => axiosClient.patch('/users/me', body).then((r) => r.data),
  updateLocation: (body) => axiosClient.patch('/users/me/location', body).then((r) => r.data),
  publicProfile: (username) =>
    axiosClient.get(`/users/${username}`).then((r) => r.data),
  uploadAvatar: (file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return axiosClient
      .post('/users/me/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  deleteMe: () => axiosClient.delete('/users/me').then((r) => r.data),
};

export const useMe = (options = {}) =>
  useQuery({
    queryKey: ['me'],
    queryFn: usersApi.me,
    ...options,
  });

export const useUpdateMe = () => {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: usersApi.updateMe,
    onSuccess: (user) => {
      dispatch(updateUser(user));
      qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Profile updated');
    },
  });
};

export const useUpdateLocation = () => {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: usersApi.updateLocation,
    onSuccess: (user) => {
      dispatch(updateUser(user));
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['clusters'] });
      toast.success('Location updated');
    },
  });
};

export const usePublicProfile = (username, options = {}) =>
  useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => usersApi.publicProfile(username),
    enabled: !!username,
    ...options,
  });

export const useUploadAvatar = () => {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: usersApi.uploadAvatar,
    onSuccess: (user) => {
      dispatch(updateUser(user));
      qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Avatar updated');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not upload avatar');
    },
  });
};

export const useDeleteMe = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.deleteMe,
    onSuccess: () => qc.clear(),
  });
};
