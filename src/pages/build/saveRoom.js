import { authApi } from '../../api/auth';
import { shadesApi } from '../../api/shades';
import { usersApi } from '../../api/users';
import { mergeIntoShades, toShadePayloads } from './starterCrate';

const count = (list) => list.reduce((n, p) => n + Object.values(p.lists).flat().length, 0);

/**
 * Saves one shade. When the server can't find an entry (it says which), or its provider doesn't answer,
 * that one is kept as the words they picked, and the others keep their covers.
 */
const saveKept = async (saveShade, picks, shadeId, lists) => {
  const left = structuredClone(lists);
  for (;;) {
    try {
      await saveShade({ shadeId, lists: left });
      return;
    } catch (err) {
      const { list, index } = err?.response?.data?.details || {};
      const entry = left[list]?.[index];
      const pick =
        entry?.providerId && picks.find((p) => String(p.providerId) === entry.providerId);
      if (!pick) throw err;
      left[list][index] = { text: pick.title };
    }
  }
};

/**
 * Keeps a room made on /build: a guest account if there is none yet (`guest`), the light, then each
 * list, added after whatever is already in it. → { full }: some lists had no space left.
 */
const saveRoom = async ({ picks, mood, guest, startSession, saveShade }) => {
  if (guest) {
    const check = await usersApi.usernameAvailable(guest.username);
    if (!check.available) throw new Error(check.reason || 'That name is taken.');
    startSession(await authApi.guest({ ...guest, username: check.username }));
  }
  await usersApi.updateMe({ roomSkin: mood }).catch(() => {});

  const mine = guest ? [] : await shadesApi.mine();
  const payloads = mergeIntoShades(toShadePayloads(picks), mine);
  for (const { shadeId, lists } of payloads) {
    await saveKept(saveShade, picks, shadeId, lists);
  }
  const before = mine.filter((s) => payloads.some((p) => p.shadeId === s.shade));
  return { full: before.length > 0 && count(payloads) < count(before) + picks.length };
};

export default saveRoom;
