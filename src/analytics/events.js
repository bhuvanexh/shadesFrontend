// Product analytics events (spec §14, Phase 9). No personal data: no ids, usernames, text,
// coordinates or URLs with identifiers. Each event may carry only the properties listed here,
// and each property only the listed values.

const SHADE = ['music', 'film', 'books', 'other', 'all'];
const MODE = ['people', 'events'];

export const EVENT_PROPS = Object.freeze({
  intro_completed: { skipped: [true, false], mode: MODE },
  shade_picked: { shade: SHADE },
  account_created: { kind: ['guest', 'google'] },
  shade_filled: { shade: SHADE },
  dot_claimed: {},
  profile_opened: { from: ['map', 'link', 'welcome'] },
  gate_shown: { reason: ['account', 'shade'] },
  fist_bump_sent: {},
  fist_bump_accepted: {},
  test_created: {},
  test_opened: {},
  test_completed: { verdict: ['Interlinked', 'Within baseline', 'Off baseline'] },
  card_shared: {
    card: ['shade', 'all', 'interlinked', 'rewind', 'rewind_life', 'room'],
    shade: SHADE,
    via: ['shared', 'downloaded', 'copied'],
  },
  event_opened: { from: ['map', 'link'], mode: MODE },
  submission_sent: {},
  chat_message_sent: { room: ['base'] },
  // Phase 36: the welcome boxes and the first-run tips on the globe.
  welcome_shown: { kind: ['people', 'events'] },
  tips_done: { skipped: [true, false] },
  // Phase 37: the stats panel.
  stats_opened: { shade: SHADE },
  // Phase 40: Rewind.
  rewind_opened: { from: ['intro', 'topbar', 'link'] },
  // Phase 55: the daily puzzle, the friend quiz and the group vote. Never names or codes.
  chaar_opened: {},
  chaar_finished: { won: [true, false], day: ['today', 'earlier'] },
  chaar_shared: { via: ['shared', 'copied', 'whatsapp'] },
  quiz_made: {},
  quiz_played: {},
  vote_started: {},
  vote_cast: {},
  rewind_story: { kind: ['year', 'life', 'prices'], finished: [true, false] },
});

/** Pure: keep only known events and allowed property values. → { name, data } or null */
export const cleanEvent = (name, props = {}) => {
  const allowed = EVENT_PROPS[name];
  if (!allowed) return null;
  const data = {};
  for (const [key, values] of Object.entries(allowed)) {
    if (props && key in props && values.includes(props[key])) data[key] = props[key];
  }
  return { name, data };
};

/** Pure: a path with identifiers replaced, e.g. /u/riya → /u/:username. Query and hash dropped. */
export const scrubPath = (path = '/') => {
  const clean = String(path).split(/[?#]/)[0] || '/';
  return clean
    .replace(/^\/u\/[^/]+/, '/u/:username')
    .replace(/^\/i\/results\/[^/]+/, '/i/results/:id')
    .replace(/^\/i\/(?!results\/)[^/]+/, '/i/:code')
    .replace(/^\/e\/[^/]+/, '/e/:id')
    .replace(/^\/g\/[^/]+/, '/g/:slug')
    .replace(/^\/q\/[^/]+/, '/q/:code')
    .replace(/^\/v\/[^/]+/, '/v/:code')
    .replace(/^\/shades\/[^/]+/, '/shades/:shade');
};

/** Pure: has the browser asked not to be tracked (Global Privacy Control or Do Not Track)? */
export const optedOut = (nav = globalThis.navigator, win = globalThis.window) =>
  Boolean(
    nav?.globalPrivacyControl === true ||
    nav?.doNotTrack === '1' ||
    win?.doNotTrack === '1' ||
    nav?.msDoNotTrack === '1',
  );
