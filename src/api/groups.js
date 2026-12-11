import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import axiosClient from '../redux/axiosClient';

// Organising groups (spec §13, Phase 11): the communities behind events. Public pages; admins
// create and edit them.
export const groupsApi = {
  list: () => axiosClient.get('/groups').then((r) => r.data),
  get: (slug) => axiosClient.get(`/groups/${encodeURIComponent(slug)}`).then((r) => r.data),
  adminAll: () => axiosClient.get('/groups/admin/all').then((r) => r.data),
  create: (body) => axiosClient.post('/groups/admin', body).then((r) => r.data),
  update: (id, body) => axiosClient.patch(`/groups/admin/${id}`, body).then((r) => r.data),
  // The logo (Phase 39): an image the browser already shrank (a data URL).
  setLogo: (id, image) =>
    axiosClient.put(`/groups/admin/${id}/logo`, { image }).then((r) => r.data),
  removeLogo: (id) => axiosClient.delete(`/groups/admin/${id}/logo`).then((r) => r.data),
};

const useViewerId = () => useSelector((state) => state.auth.user?._id || 'visitor');

/** Groups that keep hosting, most people going first. */
export const useGroups = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ['groups'], queryFn: groupsApi.list, staleTime: 60_000, enabled });

/** One group's page (I'm in / saved flags depend on the viewer). */
export const useGroup = (slug) => {
  const viewer = useViewerId();
  return useQuery({
    queryKey: ['group', slug, viewer],
    queryFn: () => groupsApi.get(slug),
    enabled: Boolean(slug),
    retry: false,
    staleTime: 30_000,
  });
};

export const useAdminGroups = () =>
  useQuery({ queryKey: ['admin', 'groups'], queryFn: groupsApi.adminAll });

/**
 * A group's logo address (Phase 39), or null. The hash in the query changes whenever the image
 * does, so the browser can keep each version for a year.
 */
export const groupLogoUrl = (group) =>
  group?.logoHash && group?.slug
    ? `${axiosClient.defaults.baseURL}/groups/${encodeURIComponent(group.slug)}/logo?v=${group.logoHash}`
    : null;

/** Create (no id) or update (id) a group; refreshes every list that shows groups. */
export const useSaveGroup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) => (id ? groupsApi.update(id, body) : groupsApi.create(body)),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
      qc.invalidateQueries({ queryKey: ['groups'] });
      qc.invalidateQueries({ queryKey: ['events'] });
      toast.success(vars.id ? 'Group saved' : 'Group interlinked');
    },
  });
};

/** The events someone is in (signed-in viewers; they can hide them). */
export const useUserPlans = (username, { enabled = true } = {}) => {
  const viewer = useViewerId();
  return useQuery({
    queryKey: ['plans', username, viewer],
    queryFn: () =>
      axiosClient.get(`/users/${encodeURIComponent(username)}/plans`).then((r) => r.data),
    enabled: Boolean(username) && enabled,
    retry: false,
    staleTime: 30_000,
  });
};
