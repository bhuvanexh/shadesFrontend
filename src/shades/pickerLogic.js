// Pure helpers for the item picker (Phase 12b). Unit-tested; the component only wires them up.

export const MUSIC_KINDS = new Set(['artist', 'album', 'song']);
export const isMusicKind = (kind) => MUSIC_KINDS.has(kind);

/** Live MusicBrainz results are only asked for when the index finds fewer than this (spec §5.5). */
export const LIVE_BELOW = 3;

/** Shortest text that searches: music is answered from our own index in milliseconds. */
export const minQueryLength = (kind) => (isMusicKind(kind) ? 1 : 2);

export const optionKey = (option) =>
  option.addAsText ? 'text' : `${option.provider}:${option.providerId}`;

const words = (text) =>
  String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

/** A result that is a real answer to what was typed (see matchStrength). */
export const STRONG = 2;

/**
 * How well a result answers what was typed, from the words alone:
 *   3  the typed words are, in order, inside the title ("not you too" in "Not You Too")
 *   2  the words not already in the artist's name are inside the title ("not you too drake" for
 *      "Not You Too" by Drake, or just "drake" for any Drake song)
 *   1  every typed word appears somewhere in the title or artist, but scattered
 *      ("not you too" in "A Little Too Not Over You")
 *   0  anything else
 * The index finds words by prefix, so a scattered match is common; this keeps those below the
 * real answers and stops Enter from picking one of them.
 */
export const matchStrength = (option, typed) => {
  const typedWords = words(typed);
  if (!typedWords.length || option.addAsText) return STRONG + 1;
  const title = words(option.title);
  const byArtist = words(option.subtitle);
  const inTitle = (needle) => ` ${title.join(' ')}`.includes(` ${needle}`);
  if (inTitle(typedWords.join(' '))) return 3;
  const rest = typedWords.filter((w) => !byArtist.some((a) => a.startsWith(w)));
  if (!rest.length || inTitle(rest.join(' '))) return 2;
  const all = [...title, ...byArtist];
  return typedWords.every((w) => all.some((a) => a.startsWith(w))) ? 1 : 0;
};

/**
 * The rows under the input, in order: real answers first (best match first, then the server's
 * order: most picked on Shades, then most listened), then weaker ones, live results after local
 * ones of the same strength, and, when something is typed, a final "use what I typed" row.
 */
export const buildOptions = ({ typed = '', suggestions = [], live = [] }) => {
  const seen = new Set();
  const options = [];
  const add = (items, section) => {
    for (const item of items) {
      const key = optionKey(item);
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({ ...item, section, strength: matchStrength(item, typed) });
    }
  };
  add(suggestions, 'suggestions');
  add(live, 'live');
  // Array.sort is stable: equal strengths keep the order above.
  options.sort((a, b) => b.strength - a.strength);
  if (typed) options.push({ addAsText: true, section: 'text', title: typed });
  return options;
};

/** How many suggestions are real answers: fewer than LIVE_BELOW means live results are fetched. */
export const strongCount = (items, typed) =>
  items.filter((item) => matchStrength(item, typed) >= STRONG).length;

/**
 * The row Enter takes and the one highlighted at first: the best real answer, else the text as
 * typed (never a weak match, which would put the wrong song in someone's list).
 */
export const defaultIndex = (options) => {
  const best = options.findIndex((o) => !o.addAsText && (o.strength ?? STRONG) >= STRONG);
  if (best >= 0) return best;
  const typed = options.findIndex((o) => o.addAsText);
  return typed >= 0 ? typed : 0;
};

/** Does any suggestion carry a cover? Then every row gets the gutter, so titles line up. */
export const anyCover = (options) => options.some((o) => !o.addAsText && o.thumbUrl);

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/**
 * How far to scroll the panel (positive = content moves up) so the input and its whole dropdown
 * fit inside the visible part of the panel. Never moves the input above the panel's top edge, and
 * never scrolls when everything already fits. All numbers are viewport pixels.
 */
export const scrollNeeded = ({
  inputTop,
  inputBottom,
  visibleTop,
  visibleBottom,
  dropdownHeight,
  gap = 4,
  margin = 16,
}) => {
  const deficit = inputBottom + gap + dropdownHeight + margin - visibleBottom;
  if (deficit <= 0) return 0;
  const room = inputTop - (visibleTop + margin);
  return Math.max(0, Math.min(deficit, room));
};

/** The tallest the dropdown may be so it ends inside the visible area (it scrolls inside if not). */
export const dropdownMaxHeight = ({
  inputBottom,
  visibleBottom,
  gap = 4,
  margin = 16,
  min = 180,
  max = 340,
}) => clamp(visibleBottom - inputBottom - gap - margin, min, max);
