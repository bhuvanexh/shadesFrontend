import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import { shadesApi, useSaveShade } from '../../api/shades';
import { fetchPublicPng, sharePng } from '../../api/share';
import track, { EVENTS } from '../../analytics/track';
import { listsWithItem } from './rewindLogic';
import copy from './rewindCopy';

const SHADE_NAME = { music: 'music', film: 'film', books: 'books' };

/**
 * "Add to my shade" from a Rewind card (Phase 40). Never changes a shade without the tap; adds the
 * item to the end of its list. Visitors are sent to sign in and come back here.
 */
export const useAddToShade = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const save = useSaveShade();
  const [busy, setBusy] = useState(false);

  const add = async (item) => {
    if (!isAuthenticated) {
      toast(copy.needAccount);
      const here = `${window.location.pathname}${window.location.search}`;
      navigate(`/login?next=${encodeURIComponent(here)}`);
      return;
    }
    setBusy(true);
    try {
      const mine = await qc.fetchQuery({ queryKey: ['my-shades'], queryFn: shadesApi.mine });
      const plan = listsWithItem(mine, item);
      const name = SHADE_NAME[plan.shade] || 'shade';
      if (plan.status === 'already') toast(copy.already);
      else if (plan.status === 'full') toast(copy.full(name));
      else if (plan.status === 'add') {
        await save.mutateAsync({ shadeId: plan.shade, lists: plan.lists });
        toast.success(copy.added(name));
      }
    } catch {
      toast.error(copy.addFailed);
    } finally {
      setBusy(false);
    }
  };
  return { add, busy };
};

/** Share a public Rewind image (the share sheet with the file, else a download). */
export const useShareImage = () => {
  const [busy, setBusy] = useState(false);
  const share = async ({ url, filename, text, link, card }) => {
    setBusy(true);
    try {
      const blob = await fetchPublicPng(url);
      const via = await sharePng(blob, { filename, title: 'Shades Rewind', text, url: link });
      if (via !== 'cancelled') {
        track(EVENTS.CARD_SHARED, { card, via });
        if (via === 'downloaded') toast.success(copy.shared);
      }
    } catch {
      toast.error(copy.shareFailed);
    } finally {
      setBusy(false);
    }
  };
  return { share, busy };
};
