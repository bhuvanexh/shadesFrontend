import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';
import { setAuth, logout as logoutAction } from '../redux/slices/authSlice';

export const authApi = {
  register: (body) => axiosClient.post('/auth/register', body).then((r) => r.data),
  login: (body) => axiosClient.post('/auth/login', body).then((r) => r.data),
  changePassword: (body) => axiosClient.post('/auth/change-password', body).then((r) => r.data),
  logout: () => axiosClient.post('/auth/logout').then((r) => r.data),
};

export const useRegister = () => {
  const dispatch = useDispatch();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: ({ user, token }) => {
      dispatch(setAuth({ user, token }));
      qc.clear();
      toast.success('Account created');
    },
    onError: (err) => {
      const msg = err?.response?.data?.message;
      if (msg) toast.error(msg);
    },
  });
};

export const useLogin = () => {
  const dispatch = useDispatch();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ user, token }) => {
      dispatch(setAuth({ user, token }));
      qc.clear();
      toast.success(`Welcome back, ${user.username}`);
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Could not sign you in';
      toast.error(msg);
    },
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => toast.success('Password updated'),
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Could not update password';
      toast.error(msg);
    },
  });

export const useLogout = () => {
  const dispatch = useDispatch();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      dispatch(logoutAction());
      qc.clear();
    },
  });
};
