import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';
import { setAuth, logout as logoutAction } from '../redux/slices/authSlice';

// v3 auth (spec §4.1–4.3): Google sign-in and guest accounts. No passwords.
export const authApi = {
  /** → { user, token } for an existing Google user, or { needsProfile: true } for a new one. */
  google: (body) => axiosClient.post('/auth/google', body).then((r) => r.data),
  guest: (profile) => axiosClient.post('/auth/guest', { profile }).then((r) => r.data),
  upgrade: (body) => axiosClient.post('/auth/upgrade', body).then((r) => r.data),
  logout: () => axiosClient.post('/auth/logout').then((r) => r.data),
  // Development only: the backend does not register these routes in production.
  devUsers: () => axiosClient.get('/auth/dev-users').then((r) => r.data),
  devLogin: (userId) => axiosClient.post('/auth/dev-login', { userId }).then((r) => r.data),
};

/** Store a { user, token } session and drop every cached query from the previous identity. */
export const useStartSession = () => {
  const dispatch = useDispatch();
  const qc = useQueryClient();
  return ({ user, token }) => {
    dispatch(setAuth({ user, token }));
    // resetQueries (not clear): open pages such as the account panel during a guest → Google
    // upgrade stay subscribed, lose the previous identity's data and refetch with the new token.
    qc.resetQueries();
    qc.setQueryData(['me'], user);
  };
};

export const useDevUsers = (enabled) =>
  useQuery({
    queryKey: ['dev-users'],
    queryFn: authApi.devUsers,
    enabled: Boolean(enabled),
    retry: false,
    staleTime: 60_000,
  });

export const useLogout = () => {
  const dispatch = useDispatch();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      dispatch(logoutAction());
      qc.clear();
      toast.success('Signed out');
    },
  });
};
