// Shooting stars (Phase 43): pure helpers for the sky page. Unit-tested.

export const LIMITS = Object.freeze({ title: 60, line: 140 });

// Placeholders that explain the form by example: a recommendation, or something said to Delhi.
export const EXAMPLES = Object.freeze([
  ['Watch Laapataa Ladies', 'Best film I saw this year. Go with your mom.'],
  ['Momos at Dolma Aunty, Lajpat Nagar', 'Go before 6 or the queue wins.'],
  ['Night drive on the DND', 'Windows down, Kho Gaye Hum Kahan on loop.'],
  ['Read The White Tiger', 'Still the sharpest Delhi novel there is.'],
  ['Sunrise at Sanjay Van', 'Nobody is there at 6 am. Go.'],
  ['Delhi, drink some water', 'It’s 45 degrees and you’re doing great.'],
  ['Listen to Prateek Kuhad’s cold/mess', 'For the metro ride home after a long day.'],
  ['Chole bhature at Sita Ram Diwan Chand', 'Skip breakfast. Trust me.'],
  ['Call your nani today', 'That’s it. That’s the star.'],
  ['Walk Mehrauli Archaeological Park', 'Ruins, peacocks, zero crowds on a weekday.'],
]);
export const exampleFor = (rand = Math.random) => EXAMPLES[Math.floor(rand() * EXAMPLES.length)];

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

/** Split text into plain and link parts: [{ text } | { text, href }] (href only for tappable sites). */
export const textParts = (text) => {
  const s = String(text ?? '');
  const parts = [];
  let last = 0;
  for (const m of s.matchAll(/https?:\/\/[^\s]+/g)) {
    // A link that ends a sentence shouldn't swallow its full stop.
    const url = m[0].replace(/[.,!?)]+$/, '');
    if (m.index > last) parts.push({ text: s.slice(last, m.index) });
    parts.push(tappable(url) ? { text: url, href: url } : { text: url });
    last = m.index + url.length;
  }
  if (last < s.length) parts.push({ text: s.slice(last) });
  return parts.filter((p) => p.text);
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

/** "burns out in 3 days" / "burns out today" / "burnt out". */
export const burnsOut = (expiresAt, now = Date.now()) => {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return 'burnt out';
  const d = Math.floor(ms / 864e5);
  if (d < 1) return 'burns out today';
  return `burns out in ${d} day${d === 1 ? '' : 's'}`;
};

export const caughtBy = (n) =>
  !n ? 'nobody has caught it yet' : n === 1 ? 'caught by 1 person' : `caught by ${n} people`;

/** The headline count under the title. */
export const skyCount = (live) =>
  !live
    ? 'The sky is clear tonight'
    : live === 1
      ? '1 star over Delhi'
      : `${live} stars over Delhi`;

/** What the server said, in our words. */
export const sendError = (err) => {
  const status = err?.response?.status;
  if (status === 429) return 'That’s your 5 stars for today. The sky refills tomorrow.';
  if (status === 400 && err?.response?.data?.message) return err.response.data.message;
  return 'Couldn’t launch it. Check your connection and try again.';
};

/** Body for POST /stars, tidied. */
export const sendBody = ({ title, line }) => ({
  title: String(title || '')
    .trim()
    .replace(/\s+/g, ' '),
  line: String(line || '')
    .trim()
    .replace(/\s+/g, ' '),
});
