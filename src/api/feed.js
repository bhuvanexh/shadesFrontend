import { useInfiniteQuery, keepPreviousData } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

export const feedApi = {
  list: ({ shade, country, state, city, search, page = 1 }) =>
    axiosClient
      .get('/feed', {
        params: { shade, country, state, city, search, page },
      })
      .then((r) => r.data),
};

export const useFeed = ({ shade, country, state, city, search }) =>
  useInfiniteQuery({
    queryKey: ['feed', shade, country, state, city, search],
    queryFn: ({ pageParam = 1 }) =>
      feedApi.list({ shade, country, state, city, search, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last?.hasMore ? (last.page || 0) + 1 : undefined),
    enabled: !!shade,
    placeholderData: keepPreviousData,
  });
