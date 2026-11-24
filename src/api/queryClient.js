import { QueryClient } from '@tanstack/react-query';

/**
 * Pure: should a failed query try again? Never for a 4xx answer (it won't change); up to twice
 * for network errors, timeouts and 5xx (slow or flaky connections, Phase 9).
 */
export const shouldRetry = (failureCount, error) => {
  const status = error?.response?.status;
  if (status && status >= 400 && status < 500) return false;
  return failureCount < 2;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      // Offline, queries pause (networkMode 'online', the default) and refetch on reconnect.
      retry: shouldRetry,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
    mutations: {
      retry: 0,
    },
  },
});
