import { useQuery } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

// Feature flags come from the backend (GET /api/v1/config, docs/v3/DECISIONS.md).
// Every flag reads as false until the server says otherwise, so a slow or failed
// request can never reveal a feature that is meant to be off.
export const FEATURE_DEFAULTS = Object.freeze({
  chat1to1: false,
  eventSubmissions: false,
  pasteImport: false,
  interlinkedTest: false,
  baseChat: false,
  nightRadio: false,
});

/** Keep only known flags, and only a real `true` turns one on. */
export const normaliseFeatures = (features) =>
  Object.fromEntries(
    Object.keys(FEATURE_DEFAULTS).map((flag) => [flag, features?.[flag] === true]),
  );

export const configApi = {
  get: () => axiosClient.get('/config').then((r) => r.data),
};

export const useFeatureFlags = () => {
  const query = useQuery({
    queryKey: ['config'],
    queryFn: configApi.get,
    staleTime: 5 * 60_000,
  });
  return normaliseFeatures(query.data?.features);
};

/** `const chatOn = useFeatureFlag('chat1to1');` */
export const useFeatureFlag = (flag) => useFeatureFlags()[flag] === true;
