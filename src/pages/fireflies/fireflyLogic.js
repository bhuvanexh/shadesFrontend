// Fireflies (Phase 41): pure helpers for the postcard and the release sheet. Unit-tested.

// Links anyone may post; only these sites are tappable (DECISIONS 2026-12-20). Everything else
// shows as plain text.
export const TAPPABLE_HOSTS = Object.freeze([
  'youtube.com',
  'youtu.be',
  'music.youtube.com',
  'instagram.com',
  'open.spotify.com',
  'spotify.com',
  'music.apple.com',
  'jiosaavn.com',
]);

const tappable = (url) => {
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== 'https:' && protocol !== 'http:') return false;
    const host = hostname.replace(/^www\./, '').replace(/^m\./, '');
    return TAPPABLE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
};

/** Split a note into text and link parts: [{ text } | { text, href }] (href only for tappable sites). */
export const noteParts = (note) => {
  const s = String(note ?? '');
  const parts = [];
  const re = /https?:\/\/[^\s]+/g;
  let last = 0;
  for (const m of s.matchAll(re)) {
    // A link that ends a sentence shouldn't swallow its full stop.
    const url = m[0].replace(/[.,!?)]+$/, '');
    if (m.index > last) parts.push({ text: s.slice(last, m.index) });
    parts.push(tappable(url) ? { text: url, href: url } : { text: url });
    last = m.index + url.length;
  }
  if (last < s.length) parts.push({ text: s.slice(last) });
  return parts.filter((p) => p.text);
};

// What a firefly can carry, with the words for it.
export const KINDS = Object.freeze([
  { kind: 'song', label: 'Song' },
  { kind: 'album', label: 'Album' },
  { kind: 'artist', label: 'Artist' },
  { kind: 'film', label: 'Film' },
  { kind: 'book', label: 'Book' },
]);
export const kindLabel = (kind) =>
  KINDS.find((k) => k.kind === kind)?.label ||
  { director: 'Director', author: 'Author' }[kind] ||
  'Something';

/** "Saket → Dwarka → Noida" from a starting area and postmarks (at most `max` stops shown). */
export const journey = (originLabel, postmarks = [], max = 5) => {
  const stops = [originLabel, ...postmarks.map((p) => p.label)].filter(Boolean);
  if (stops.length <= max) return stops.join(' → ');
  return [stops[0], '…', ...stops.slice(-(max - 2))].join(' → ');
};

/** The body a release sends. form: { kind, pick, text, note, sign, nickname, areaKey } */
export const releaseBody = (form) => {
  const item = form.pick
    ? {
        kind: form.pick.kind || form.kind,
        provider: form.pick.provider,
        providerId: form.pick.providerId,
      }
    : { kind: form.kind, text: form.text.trim() };
  return {
    item,
    note: form.note.trim(),
    sign: form.sign,
    ...(form.sign === 'nickname' && { nickname: form.nickname.trim() }),
    ...(form.areaKey && { areaKey: form.areaKey }),
  };
};

/** How long ago, roughly: "just now", "3 h ago", "2 days ago". */
export const ago = (date, now = Date.now()) => {
  const min = Math.max(0, Math.round((now - new Date(date).getTime()) / 60000));
  if (min < 2) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
};
