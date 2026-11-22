// Profile rules mirrored from backend/src/constants/profile.js (spec §4.4). The server is the
// authority; these give instant feedback while typing. Keep both copies in sync.

export const AVATAR_IDS = Array.from(
  { length: 24 },
  (_, i) => `av${String(i + 1).padStart(2, '0')}`,
);
export const AVATAR_SPRITE = '/avatars.svg';

export const USERNAME_REGEX = /^[a-z0-9_.]{3,20}$/;
export const PRONOUN_PRESETS = ['she/her', 'he/him', 'they/them'];
export const PRONOUNS_MAX = 20;

export const LOCATION_COPY =
  'Your dot sits within about a kilometre of you, never your exact spot.';

// Socials (visible only to accepted connections). `kind: 'handle'` is stored bare (no @, no URL);
// `kind: 'url'` is a full https link.
export const SOCIALS = [
  {
    key: 'instagram',
    label: 'Instagram',
    kind: 'handle',
    placeholder: 'yourhandle',
    host: 'instagram.com/',
    pattern: /^[a-zA-Z0-9_.]{1,30}$/,
    url: (h) => `https://instagram.com/${h}`,
  },
  {
    key: 'letterboxd',
    label: 'Letterboxd',
    kind: 'handle',
    placeholder: 'yourhandle',
    host: 'letterboxd.com/',
    pattern: /^[a-zA-Z0-9_]{2,15}$/,
    url: (h) => `https://letterboxd.com/${h}/`,
  },
  {
    key: 'spotify',
    label: 'Spotify',
    kind: 'url',
    placeholder: 'https://open.spotify.com/user/… or /playlist/…',
    pattern:
      /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(?:user|playlist)\/[A-Za-z0-9._-]+\/?(?:\?[^\s]*)?$/,
    url: (v) => v,
  },
  {
    key: 'goodreads',
    label: 'Goodreads',
    kind: 'url',
    placeholder: 'https://www.goodreads.com/user/show/…',
    pattern:
      /^https:\/\/(?:www\.)?goodreads\.com\/(?:user\/show|author\/show)\/\d+[A-Za-z0-9._-]*\/?$/,
    url: (v) => v,
  },
  {
    key: 'discord',
    label: 'Discord',
    kind: 'handle',
    placeholder: 'username',
    pattern: /^[a-z0-9_.]{2,32}$/,
    url: () => null,
  },
  {
    key: 'x',
    label: 'X',
    kind: 'handle',
    placeholder: 'yourhandle',
    host: 'x.com/',
    pattern: /^[A-Za-z0-9_]{1,15}$/,
    url: (h) => `https://x.com/${h}`,
  },
  {
    key: 'other',
    label: 'Other link',
    kind: 'url',
    placeholder: 'https://…',
    pattern: /^https?:\/\/[^\s]{3,190}$/,
    url: (v) => v,
  },
];
