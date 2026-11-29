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

/** The main artist's name from a subtitle like "Drake feat. Chris Brown · 2020". */
const mainArtist = (subtitle) =>
  words(
    String(subtitle ?? '')
      .split(' · ')[0]
      .split(/\s+(?:feat\.?|ft\.?|&|x|with)\s+|,/i)[0],
  ).join(' ');

/** A result that is a real answer to what was typed (see matchStrength). */
export const STRONG = 2;

/**
 * How well a result answers what was typed, from the words alone:
 *   4  exactly the title, or the title and its artist ("drake" for the artist Drake)
 *   3  the typed words in order inside the title ("not you" in "Not You Too"), or exactly the
 *      artist's name ("drake" for Drake's songs, not Nick Drake's)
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
  const typedText = typedWords.join(' ');
  const titleText = title.join(' ');
  const artist = option.kind === 'artist' ? '' : mainArtist(option.subtitle);
  if (typedText === titleText || (artist && typedText === `${titleText} ${artist}`)) return 4;
  const inTitle = (needle) => ` ${titleText}`.includes(` ${needle}`);
  if (inTitle(typedText) || (artist && typedText === artist)) return 3;
  const rest = typedWords.filter((w) => !byArtist.some((a) => a.startsWith(w)));
  if (!rest.length || inTitle(rest.join(' '))) return 2;
  const all = [...title, ...byArtist];
  return typedWords.every((w) => all.some((a) => a.startsWith(w))) ? 1 : 0;
};

/** One song by one artist, whichever catalogue it came from. */
export const sameThingKey = (item) =>
  `${item.kind}|${words(item.title).join(' ')}|${item.kind === 'artist' ? '' : mainArtist(item.subtitle)}`;

/**
 * The rows under the input. Sources: `suggestions` (our own index, instant), `external` (Apple's
 * India catalogue, from the browser) and `live` (MusicBrainz through our server, the fallback).
 * One row per song even when several sources have it (the indexed one is kept: people have
 * picked it). Order:
 *   1. how well it answers what was typed (matchStrength)
 *   2. how many people on Shades list it (Delhi's own taste)
 *   3. on Apple's India most-played chart
 *   4. Apple's order (popularity in India), then our index's order, then MusicBrainz's
 * and, when something is typed, a final "use what I typed" row.
 */
export const buildOptions = ({ typed = '', suggestions = [], external = [], live = [] }) => {
  const byKey = new Map();
  const options = [];
  const add = (items, section, base) => {
    items.forEach((item, i) => {
      const order = base + i;
      const same = byKey.get(optionKey(item)) || byKey.get(sameThingKey(item));
      if (same) {
        same.order = Math.min(same.order, order); // keep the better position
        return;
      }
      const option = { ...item, section, order, strength: matchStrength(item, typed) };
      byKey.set(optionKey(item), option);
      byKey.set(sameThingKey(item), option);
      options.push(option);
    });
  };
  add(suggestions, 'suggestions', 1000);
  add(external, 'external', 0);
  add(live, 'live', 2000);
  options.sort(
    (a, b) =>
      b.strength - a.strength ||
      (b.userCount || 0) - (a.userCount || 0) ||
      Number(Boolean(b.charted)) - Number(Boolean(a.charted)) ||
      a.order - b.order,
  );
  if (typed) options.push({ addAsText: true, section: 'text', title: typed });
  return options;
};

/**
 * Is our own index's answer certain enough to skip asking Apple (and spend none of the person's
 * ~20 calls a minute)? Only when the top local result is exactly what was typed (title, or title
 * and artist) and is known to be wanted here: someone on Shades listed it, or it's on the chart.
 */
export const localIsCertain = (localHits, typed) => {
  const top = localHits[0];
  if (!top) return false;
  const t = words(typed).join(' ');
  const title = words(top.title).join(' ');
  const exact = t === title || t === `${title} ${mainArtist(top.subtitle)}`;
  return exact && ((top.userCount || 0) > 0 || Boolean(top.charted));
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
