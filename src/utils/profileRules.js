// Client-side mirrors of the backend profile rules (services/users/profileRules.js), for instant
// feedback. The server re-checks everything, including profanity and reserved names.
import { PRONOUNS_MAX, SOCIALS, USERNAME_REGEX } from '../constants/profile';

export const normalizeUsername = (raw) =>
  String(raw ?? '')
    .trim()
    .toLowerCase();

/** null when the shape is fine, else a message. Availability is checked by the server. */
export const usernameShapeError = (raw) => {
  const username = normalizeUsername(raw);
  if (!username) return 'Pick a username.';
  if (!USERNAME_REGEX.test(username)) {
    return 'Use 3–20 characters: lowercase letters, numbers, underscores and dots.';
  }
  if (/^[_.]|[_.]$/.test(username) || /[_.]{2}/.test(username)) {
    return 'Dots and underscores can’t start, end or repeat.';
  }
  return null;
};

export const pronounsError = (raw) => {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  if (value.length > PRONOUNS_MAX) return `Up to ${PRONOUNS_MAX} characters.`;
  if (!/^[\p{L}\p{M} /'-]+$/u.test(value)) return 'Use letters, spaces, / and -.';
  return null;
};

const HANDLE_HOSTS = {
  instagram: /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#]+)/i,
  letterboxd: /^(?:https?:\/\/)?(?:www\.)?letterboxd\.com\/([^/?#]+)/i,
  x: /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/([^/?#]+)/i,
};

/** Same normalisation as the server: pasted profile URLs and @handles become bare handles. */
export const normalizeSocial = (key, raw) => {
  let value = String(raw ?? '').trim();
  if (!value) return '';
  const hostMatch = HANDLE_HOSTS[key]?.exec(value);
  if (hostMatch) value = hostMatch[1];
  if (['instagram', 'letterboxd', 'x', 'discord'].includes(key)) value = value.replace(/^@+/, '');
  if (key === 'discord') value = value.toLowerCase();
  return value;
};

export const socialError = (key, raw) => {
  const def = SOCIALS.find((s) => s.key === key);
  if (!def) return 'Unknown social.';
  const value = normalizeSocial(key, raw);
  if (!value) return null;
  return def.pattern.test(value)
    ? null
    : `That ${def.label} ${def.kind === 'url' ? 'link' : 'handle'} doesn’t look right.`;
};

/** Link for a stored social value, or null when the platform has no public profile URL. */
export const socialUrl = (key, value) => {
  if (!value) return null;
  return SOCIALS.find((s) => s.key === key)?.url(value) || null;
};
