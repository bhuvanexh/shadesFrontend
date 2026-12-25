import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useFeatureFlag } from '../api/config';
import { getSeenAt, useBaseLatest } from '../api/base';

/** Is /b/ (Base, spec §12) on, and did messages arrive since you last looked? */
const useBaseUnread = () => {
  const enabled = useFeatureFlag('baseChat');
  const open = useLocation().pathname === '/base';
  const { data } = useBaseLatest({ enabled: enabled && !open });
  const [seenAt, setSeenAt] = useState(getSeenAt);
  useEffect(() => {
    if (!open) setSeenAt(getSeenAt());
  }, [open]);
  const unread =
    enabled &&
    !open &&
    Boolean(data?.latestAt) &&
    (!seenAt || new Date(data.latestAt) > new Date(seenAt));
  return { enabled, unread };
};

export default useBaseUnread;
