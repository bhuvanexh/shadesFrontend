import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axiosClient from '../redux/axiosClient';

// Cards and the Interlinked test (spec §11). Your own shade cards need your account (they carry
// full lists); Interlinked result cards are public by their unguessable id.
const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

export const shareApi = {
  myCard: (shade) =>
    axiosClient.get(`/cards/me/${shade}.png`, { responseType: 'blob' }).then((r) => r),
  createTest: () => axiosClient.post('/interlinked').then((r) => r.data),
  test: (code) => axiosClient.get(`/interlinked/${code}`).then((r) => r.data),
  take: (code) => axiosClient.post(`/interlinked/${code}/take`).then((r) => r.data),
  result: (slug) => axiosClient.get(`/interlinked/results/${slug}`).then((r) => r.data),
};

/** Public image URL of an Interlinked result card. */
export const resultCardUrl = (slug) => `${API}/cards/interlinked/${slug}.png`;

/** The axios client unwraps JSON bodies; for blobs it returns the Blob itself. */
export const fetchMyCard = async (shade) => {
  const blob = await shareApi.myCard(shade);
  return blob instanceof Blob ? blob : new Blob([blob], { type: 'image/png' });
};

export const fetchPublicPng = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Card ${res.status}`);
  return res.blob();
};

export const useInterlinkedTest = (code, { enabled = true } = {}) =>
  useQuery({
    queryKey: ['interlinked', code],
    queryFn: () => shareApi.test(code),
    enabled: Boolean(code) && enabled,
    retry: false,
  });

export const useInterlinkedResult = (slug) =>
  useQuery({
    queryKey: ['interlinked-result', slug],
    queryFn: () => shareApi.result(slug),
    enabled: Boolean(slug),
    retry: false,
  });

export const useTakeTest = (code) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => shareApi.take(code),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['interlinked', code] }),
  });
};

export const useCreateTest = () => useMutation({ mutationFn: shareApi.createTest });

/**
 * Share a PNG (spec §11.1): the Web Share API with the file where the browser allows it (Android
 * Chrome, iOS Safari → straight into stories), otherwise download it. → 'shared' | 'downloaded' |
 * 'cancelled'
 */
export const sharePng = async (blob, { filename, title, text, url }) => {
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text: url ? `${text} ${url}` : text });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 5000);
  return 'downloaded';
};

/** Share words that already carry their link (a puzzle result): the share sheet, else copy them. */
export const shareWords = async (text) => {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }
  await navigator.clipboard?.writeText(text);
  return 'copied';
};

/** Opens WhatsApp with the words ready to send, on phones and on WhatsApp Web. */
export const whatsAppUrl = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/** Share a link: the share sheet where available, else copy to the clipboard. */
export const shareLink = async ({ title, text, url }) => {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }
  await navigator.clipboard?.writeText(url);
  return 'copied';
};
