// Rewind (Phase 40): pure helpers for the story player, the price chart and "Add to my shade".
// No React, no network; unit-tested in rewindLogic.test.js.

// ---------- Story navigation ----------

/** Move inside a story of `count` slides. → { index, done } (done: tapped past the last slide). */
export const step = (index, count, dir) => {
  if (count <= 0) return { index: 0, done: dir > 0 };
  const next = index + dir;
  if (next >= count) return { index: count - 1, done: true };
  return { index: Math.max(0, next), done: false };
};

/** Which side of the screen a tap landed on: the left third goes back, the rest forward. */
export const tapDirection = (x, width) => (width > 0 && x < width / 3 ? -1 : 1);

/** A horizontal swipe worth acting on: → -1 (to the previous), 1 (to the next) or 0. */
export const swipeDirection = (dx, dy, min = 48) => {
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy) * 1.2) return 0;
  return dx < 0 ? 1 : -1;
};

// ---------- Look ----------

// Each card type gets its own colour pair (Wrapped-style: every card is its own poster), tuned to
// the Delhi noir palette. [background, accent]
export const TYPE_LOOK = Object.freeze({
  film: ['#2a0a1f', '#ff4f96'],
  song: ['#07202a', '#3de8ff'],
  album: ['#0b1a2e', '#7aa7ff'],
  book: ['#24170a', '#ffb547'],
  launch: ['#101f0c', '#a6ff4d'],
  sport: ['#0a1d2b', '#4dd2ff'],
  politics: ['#16161c', '#d8dbe3'],
  delhi: ['#2b1206', '#ff8a3d'],
  loss: ['#121216', '#b9bfcc'],
  tragedy: ['#0e1116', '#8fa3bf'],
  world: ['#17102b', '#b68cff'],
  vibe: ['#2b0a2b', '#ff7ae6'],
});
export const lookFor = (type) => TYPE_LOOK[type] || ['#150f1f', '#ffb547'];

export const TYPE_LABEL = Object.freeze({
  film: 'Film of the year',
  song: 'The song',
  album: 'The album',
  book: 'The book',
  launch: 'Launched',
  sport: 'Sport',
  politics: 'India decided',
  delhi: 'Delhi',
  loss: 'We lost',
  tragedy: 'The year also brought',
  world: 'The world',
  vibe: 'The vibe',
});

// ---------- Numbers ----------

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const INR0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** ₹ with Indian digit grouping: 48651 → "₹48,651", 23.94 → "₹23.94". */
export const rupees = (value, decimals = 2) =>
  value == null ? '—' : `₹${(decimals === 0 ? INR0 : INR).format(value)}`;

/** Count-up easing for animated numbers (ease-out cubic), t in 0..1. */
export const easeOut = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** How many times more something costs now: 4045 → 130000 = "32×". Null when unknown. */
export const timesMore = (then, now) => {
  if (!then || !now) return null;
  const x = now / then;
  return x >= 10 ? `${Math.round(x)}×` : `${x.toFixed(1)}×`;
};

/** What ₹100 of `year` buys today, by a price series. → number or null */
export const hundredThen = (points, year, nowYear) => {
  const then = points.find((p) => p.year === year)?.value;
  const now = points.find((p) => p.year === nowYear)?.value;
  return then && now ? (100 * now) / then : null;
};

// ---------- Price chart ----------

/**
 * SVG path for a price series, scaled into width × height with padding.
 * → { d, dots: [{ x, y, year, value }], min, max } — d is '' with fewer than two points.
 */
export const chartPath = (points, { width, height, pad = 8, first, last }) => {
  const pts = [...points].sort((a, b) => a.year - b.year);
  if (pts.length < 2) return { d: '', dots: [], min: null, max: null };
  const x0 = first ?? pts[0].year;
  const x1 = last ?? pts[pts.length - 1].year;
  const values = pts.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const sx = (year) => pad + ((year - x0) / (x1 - x0 || 1)) * (width - pad * 2);
  const sy = (value) => height - pad - ((value - min) / span) * (height - pad * 2);
  const dots = pts.map((p) => ({ x: sx(p.year), y: sy(p.value), year: p.year, value: p.value }));
  const d = dots.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return { d, dots, min, max };
};

// ---------- Add to my shade ----------

// Which list of which shade a catalogue kind goes into (spec §5.1).
export const LIST_FOR_KIND = Object.freeze({
  artist: { shade: 'music', list: 'artists' },
  album: { shade: 'music', list: 'albums' },
  song: { shade: 'music', list: 'songs' },
  film: { shade: 'film', list: 'films' },
  book: { shade: 'books', list: 'books' },
});
export const LIST_MAX = 5;

const entryOf = (item) =>
  item.provider === 'text'
    ? { text: item.title }
    : { provider: item.provider, providerId: item.providerId };

/**
 * The lists to save after adding `item` to the end of its list.
 * myShades: GET /users/me/shades (each { shade, lists: { listId: [{ item }] } }).
 * → { status: 'add', shade, lists } | { status: 'already' | 'full' | 'unsupported', shade? }
 */
export const listsWithItem = (myShades, item) => {
  const target = item && LIST_FOR_KIND[item.kind];
  if (!target || !item.provider || item.provider === 'text') return { status: 'unsupported' };
  const shade = (myShades || []).find((s) => s.shade === target.shade);
  const current = shade?.lists || {};
  const lists = Object.fromEntries(
    Object.entries(current).map(([id, entries]) => [id, entries.map((e) => entryOf(e.item))]),
  );
  const list = lists[target.list] || [];
  if (list.some((e) => e.provider === item.provider && e.providerId === item.providerId))
    return { status: 'already', shade: target.shade };
  if (list.length >= LIST_MAX) return { status: 'full', shade: target.shade };
  lists[target.list] = [...list, { provider: item.provider, providerId: item.providerId }];
  return { status: 'add', shade: target.shade, lists };
};

// ---------- Birth year ----------

const BORN_KEY = 'shades_rewind_born';
/** The birth year typed on this device (never sent to an account). */
export const readBorn = () => {
  try {
    const v = Number(window.localStorage.getItem(BORN_KEY));
    return Number.isInteger(v) && v > 1900 ? v : null;
  } catch {
    return null;
  }
};
export const saveBorn = (year) => {
  try {
    window.localStorage.setItem(BORN_KEY, String(year));
  } catch {
    /* private mode */
  }
};
