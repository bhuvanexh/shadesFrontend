import { useMemo } from 'react';
import { useMyShades } from '../../api/shades';

/** Item ids in the viewer's own shades, for the "you" tag. */
export const useMyItemIds = () => {
  const mine = useMyShades();
  return useMemo(() => {
    const ids = new Set();
    for (const shade of mine.data || []) {
      for (const list of Object.values(shade.lists || {}))
        list.forEach((e) => e.item?.id && ids.add(String(e.item.id)));
    }
    return ids;
  }, [mine.data]);
};
