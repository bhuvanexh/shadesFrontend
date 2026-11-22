// Pure helpers for the shade editor: list state, payloads, reordering, the "Interlinked." toast.
import { LIST_MAX } from './registry';

const normalize = (text) =>
  String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();

/** Stable identity for an entry: the catalogue id, or the normalised text for text items. */
export const entryKey = (item) =>
  item.provider && item.provider !== 'text'
    ? `${item.provider}:${item.providerId}`
    : `text:${normalize(item.title ?? item.text)}`;

/** What the API needs for one entry. Titles are never sent for catalogue items. */
export const entryRef = (item) =>
  item.provider && item.provider !== 'text'
    ? { provider: item.provider, providerId: item.providerId }
    : { text: item.title ?? item.text };

const toEntry = (item) => ({ key: entryKey(item), item });

/** A saved shade from the API → editor state { listId: [{ key, item }] }. */
export const fromSaved = (definition, saved) =>
  Object.fromEntries(
    definition.lists.map(({ id }) => [
      id,
      (saved?.lists?.[id] || [])
        .slice()
        .sort((a, b) => a.rank - b.rank)
        .map((e) => toEntry(e.item)),
    ]),
  );

/** Editor state → PUT body lists, in rank order. */
export const toPayload = (definition, state) =>
  Object.fromEntries(
    definition.lists.map(({ id }) => [id, (state[id] || []).map((e) => entryRef(e.item))]),
  );

export const totalCount = (state) => Object.values(state).reduce((n, list) => n + list.length, 0);

/**
 * Add an item to a list. → { list, added, reason } where reason is 'duplicate' | 'full' when
 * nothing was added.
 */
export const addEntry = (list, item) => {
  const entry = toEntry(item);
  if (list.some((e) => e.key === entry.key)) return { list, added: false, reason: 'duplicate' };
  if (list.length >= LIST_MAX) return { list, added: false, reason: 'full' };
  return { list: [...list, entry], added: true };
};

export const removeEntry = (list, key) => list.filter((e) => e.key !== key);

export const moveEntry = (list, from, to) => {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = list.slice();
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
};

/**
 * The "Interlinked." toast (spec §5.1): shown when an item is added, but a burst of quick adds
 * shows it once. Each add within `quietMs` of the last one extends the quiet period.
 */
export const createInterlinkedNotifier = (show, quietMs = 1500, now = () => Date.now()) => {
  let quietUntil = 0;
  return () => {
    const t = now();
    if (t >= quietUntil) show();
    quietUntil = t + quietMs;
  };
};
