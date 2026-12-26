import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';
import { deviceId } from '../utils/deviceId';

// Things to send (Phase 55): the friend quiz and the group vote. Neither needs an account to play; the browser's random id counts one go per phone.
const withDevice = () => ({ headers: { 'X-Shades-Device': deviceId() } });
const data = (r) => r.data;

export const playApi = {
  myQuiz: () => axiosClient.get('/quiz/mine').then(data),
  makeQuiz: (pairs) => axiosClient.post('/quiz', { pairs }).then(data),
  removeQuiz: () => axiosClient.delete('/quiz/mine').then(data),
  removePlay: (id) => axiosClient.delete(`/quiz/mine/plays/${id}`).then(data),
  quiz: (code) => axiosClient.get(`/quiz/${code}`, withDevice()).then(data),
  playQuiz: (code, body) => axiosClient.post(`/quiz/${code}/play`, body, withDevice()).then(data),
  startVote: (events) => axiosClient.post('/votes', { events }, withDevice()).then(data),
  vote: (code) => axiosClient.get(`/votes/${code}`, withDevice()).then(data),
  castVote: (code, body) => axiosClient.post(`/votes/${code}/vote`, body, withDevice()).then(data),
};

export const useMyQuiz = ({ enabled = true } = {}) =>
  useQuery({ queryKey: ['quiz', 'mine'], queryFn: playApi.myQuiz, enabled });
export const useQuiz = (code) =>
  useQuery({
    queryKey: ['quiz', code],
    queryFn: () => playApi.quiz(code),
    retry: false,
    refetchOnWindowFocus: false,
  });
const useQuizChange = (mutationFn) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quiz', 'mine'] }),
  });
};
export const useMakeQuiz = () => useQuizChange(playApi.makeQuiz);
export const useRemoveQuiz = () => useQuizChange(playApi.removeQuiz);
export const useRemovePlay = () => useQuizChange(playApi.removePlay);

/** A live vote: asks again every ten seconds while the page is on screen. */
export const useVote = (code) =>
  useQuery({
    queryKey: ['vote', code],
    queryFn: () => playApi.vote(code),
    retry: false,
    refetchInterval: (q) => (q.state.error ? false : 10_000),
  });

/** The server's own words for what went wrong, or ours. */
export const errorText = (err, fallback = 'That didn’t work. Try again.') =>
  err?.response?.status === 429
    ? 'Too many tries. Wait a little.'
    : err?.response?.data?.message || err?.message || fallback;
