import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';
import { updateUser } from '../redux/slices/authSlice';
import { deviceId } from '../utils/deviceId';

export const usersApi = {
  me: () => axiosClient.get('/users/me').then((r) => r.data),
  updateMe: (body) => axiosClient.patch('/users/me', body).then((r) => r.data),
  // Only ever a cell id (+ the picked area's key, to name it). Never coordinates (spec §4.5).
  setLocation: ({ h3Cell, areaKey = null }) =>
    axiosClient.put('/users/me/location', { h3Cell, areaKey }).then((r) => r.data),
  clearLocation: () => axiosClient.delete('/users/me/location').then((r) => r.data),
  usernameAvailable: (u) =>
    axiosClient.get('/users/username-available', { params: { u } }).then((r) => r.data),
  publicProfile: (username) => axiosClient.get(`/users/${username}`).then((r) => r.data),
  roomNotes: (username) => axiosClient.get(`/users/${username}/notes`).then((r) => r.data),
  createRoomNote: (username, body) =>
    axiosClient
      .post(`/users/${username}/notes`, body, { headers: { 'x-device-id': deviceId() } })
      .then((r) => r.data),
  approveRoomNote: (noteId) =>
    axiosClient.patch(`/users/me/notes/${noteId}/approve`).then((r) => r.data),
  deleteRoomNote: (noteId) => axiosClient.delete(`/users/me/notes/${noteId}`).then((r) => r.data),
  deleteMe: () => axiosClient.delete('/users/me').then((r) => r.data),
};

export const useMe = (options = {}) =>
  useQuery({
    queryKey: ['me'],
    queryFn: usersApi.me,
    ...options,
  });

// refreshPeople: the change moves or removes this person's dot, so the globe's data is re-read now
// instead of after its 1 to 5 minute freshness window.
const useMeMutation = (mutationFn, successMessage, { refreshPeople = false } = {}) => {
  const qc = useQueryClient();
  const dispatch = useDispatch();
  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      dispatch(updateUser(user));
      qc.setQueryData(['me'], user);
      if (refreshPeople) qc.invalidateQueries({ queryKey: ['people'] });
      if (successMessage) toast.success(successMessage);
    },
  });
};

export const useUpdateMe = () => useMeMutation(usersApi.updateMe, 'Saved. All interlinked');
export const useSetLocation = () =>
  useMeMutation(usersApi.setLocation, 'Location interlinked', { refreshPeople: true });
export const useClearLocation = () =>
  useMeMutation(usersApi.clearLocation, 'Location removed', { refreshPeople: true });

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

export const useRoomNotes = (username, options = {}) =>
  useQuery({
    queryKey: ['room-notes', username],
    queryFn: () => usersApi.roomNotes(username),
    enabled: Boolean(username),
    staleTime: 20_000,
    ...options,
  });

export const useCreateRoomNote = (username) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => usersApi.createRoomNote(username, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-notes', username] }),
  });
};

export const useApproveRoomNote = (username) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId) => usersApi.approveRoomNote(noteId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-notes', username] }),
  });
};

export const useDeleteRoomNote = (username) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId) => usersApi.deleteRoomNote(noteId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['room-notes', username] }),
  });
};
