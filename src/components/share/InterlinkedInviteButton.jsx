import toast from 'react-hot-toast';
import SecondaryButton from '../buttons/SecondaryButton';
import { shareLink, useCreateTest } from '../../api/share';
import { useFeatureFlag } from '../../api/config';
import track, { EVENTS } from '../../analytics/track';

/**
 * "Interlinked test" (spec §8, §11.2): shares or copies your test link, "Take the Interlinked test
 * with me" (Phase 11: shortened so it sits on one line next to "Share my card").
 */
const InterlinkedInviteButton = ({ username }) => {
  const enabled = useFeatureFlag('interlinkedTest');
  const create = useCreateTest();
  if (!enabled) return null;

  const invite = async () => {
    try {
      const { code, created } = await create.mutateAsync();
      if (created) track(EVENTS.TEST_CREATED);
      const url = `${window.location.origin}/i/${code}`;
      const how = await shareLink({
        title: 'The Interlinked test',
        text: `How interlinked are you with @${username}? Fill one shade and see.`,
        url,
      });
      if (how === 'copied') toast.success('Test link copied. Go interlink');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t make your test link.');
    }
  };

  return (
    <SecondaryButton onClick={invite} disabled={create.isPending}>
      Interlinked test
    </SecondaryButton>
  );
};

export default InterlinkedInviteButton;
