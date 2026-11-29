// Pure helpers for the item picker (Phase 12b). Unit-tested; the component only wires them up.

export const MUSIC_KINDS = new Set(['artist', 'album', 'song']);
export const isMusicKind = (kind) => MUSIC_KINDS.has(kind);

/** Live MusicBrainz results are only asked for when the index finds fewer than this (spec §5.5). */
export const LIVE_BELOW = 3;

/** Shortest text that searches: music is answered from our own index in milliseconds. */
export const minQueryLength = (kind) => (isMusicKind(kind) ? 1 : 2);

export const optionKey = (option) =>
  option.addAsText ? 'text' : `${option.provider}:${option.providerId}`;

/**
 * The rows under the input, in order: suggestions exactly as the server ranked them (most picked
 * on Shades, then most listened), then live results not already shown, then, when something is
 * typed, a final "use what I typed" row. Row 0 is what Enter picks: the best suggestion, or the
 * typed text when nothing was found.
 */
export const buildOptions = ({ typed = '', suggestions = [], live = [] }) => {
  const seen = new Set();
  const options = [];
  const add = (items, section) => {
    for (const item of items) {
      const key = optionKey(item);
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({ ...item, section });
    }
  };
  add(suggestions, 'suggestions');
  add(live, 'live');
  if (typed) options.push({ addAsText: true, section: 'text', title: typed });
  return options;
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
