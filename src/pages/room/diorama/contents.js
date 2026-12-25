import { roomWalls } from '../roomLogic';

// The room (Phase 54, spec §8). Pure helpers, unit-tested: what stands where, how the covers share one
// sheet, and how the camera frames each part of the room. The drawing is in engine.js.

export const MOODS = Object.freeze([
  { id: 'night', label: 'Night' },
  { id: 'gold', label: 'Golden hour' },
  { id: 'rain', label: 'Monsoon' },
]);
export const moodOf = (id) => (MOODS.some((m) => m.id === id) ? id : 'night');

/** How many of each the room itself shows; the sheet lists all of them. */
export const SLOTS = Object.freeze({ films: 5, books: 8, music: 6, notes: 4 });
/** The poster wall has this many frames: the ones without a film hold our own wordless prints. */
export const FRAMES = 7;

const IST = { timeZone: 'Asia/Kolkata' };
/** "Sat, 27 Dec" in IST. */
export const ticketDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        ...IST,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : '';

/** Upcoming plans, soonest first: going, then interested. */
export const upcomingPlans = (plans, now = Date.now()) => {
  if (!plans?.visible) return [];
  const seen = new Set();
  return [...(plans.items || []), ...(plans.interested || [])]
    .filter((e) => e && !seen.has(e._id) && seen.add(e._id))
    .filter((e) => !e.startsAt || new Date(e.endsAt || e.startsAt).getTime() >= now)
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
};

/**
 * What is in the room. profile: GET /users/:username; plans: GET /users/:username/plans (or null).
 * Music: the #1 song (else album) is first, on the turntable. Names (artists, directors, authors) have
 * no covers, so the sheet lists them.
 */
export const stock = (profile, plans, now = Date.now()) => {
  const walls = Object.fromEntries(roomWalls(profile).map((w) => [w.shade, w]));
  const music = [...walls.music.covers].sort(
    (a, b) =>
      (a.key.startsWith('songs:') ? 0 : 1) - (b.key.startsWith('songs:') ? 0 : 1) ||
      a.rank - b.rank,
  );
  const upcoming = upcomingPlans(plans, now);
  return {
    films: walls.film.covers,
    books: walls.books.covers,
    music,
    names: {
      films: walls.film.names.map((n) => n.title),
      books: walls.books.names.map((n) => n.title),
      music: walls.music.names.map((n) => n.title),
    },
    plans: { hidden: Boolean(plans && !plans.visible), next: upcoming[0] || null, all: upcoming },
  };
};

/** The words on the monitor. */
export const screenText = ({ plans }, { signedIn, editable }) => {
  if (plans.next)
    return { small: 'Up next', big: plans.next.title, foot: ticketDate(plans.next.startsAt) };
  if (plans.hidden) return { small: 'Plans', big: 'Kept private', foot: '' };
  if (!signedIn) return { small: 'Plans', big: 'Sign in to see', foot: '' };
  return { small: 'Plans', big: editable ? 'Nothing planned yet' : 'No plans yet', foot: '' };
};

/**
 * Packs rectangles into rows on one sheet. cells: [{ id, w, h }] → { rects: { id: {x,y,w,h} }, height }.
 * Tallest first; `gap` keeps neighbours from bleeding into each other when the sheet is shrunk.
 */
export const packSheet = (cells, width, gap = 8) => {
  const rects = {};
  let x = gap;
  let y = gap;
  let row = 0;
  for (const c of [...cells].sort((a, b) => b.h - a.h)) {
    if (x + c.w + gap > width && x > gap) {
      x = gap;
      y += row + gap;
      row = 0;
    }
    rects[c.id] = { x, y, w: c.w, h: c.h };
    x += c.w + gap;
    row = Math.max(row, c.h);
  }
  return { rects, height: y + row + gap };
};

/** The part of an image that fills w × h without stretching (like object-fit: cover). */
export const coverCrop = (iw, ih, w, h) => {
  const k = Math.max(w / iw, h / ih);
  const sw = w / k;
  const sh = h / k;
  return { sx: (iw - sw) / 2, sy: (ih - sh) / 2, sw, sh };
};

/** Half the floor, and the wall height, in metres. */
export const HALF = 1.75;
export const WALL = 3.25;

/**
 * Where the camera looks: a target, an angle round it (0° faces the back wall, 90° the left one), a
 * height angle, the size to fit on screen, and how far a drag may swing.
 */
export const VIEWS = Object.freeze({
  room: { t: [-0.05, 1.3, -0.05], az: 45, el: 29, w: 5.25, h: 5.9, swing: 36 },
  films: { t: [-HALF, 2.1, 0.32], az: 82, el: 3, w: 2.72, h: 1.86, swing: 14 },
  books: { t: [-1.13, 1.36, -HALF + 0.2], az: 9, el: 4, w: 1.32, h: 1.5, swing: 14 },
  music: { t: [-HALF + 0.44, 0.66, -0.84], az: 64, el: 24, w: 1.6, h: 1.2, swing: 20 },
  plans: { t: [0.62, 1.12, -HALF + 0.3], az: 10, el: 10, w: 1.75, h: 1.15, swing: 18 },
  notes: { t: [1.43, 1.9, -HALF], az: 8, el: 1, w: 0.72, h: 0.6, swing: 12 },
});

/** How far the camera draws, in metres: past the far corner even when a tall sheet pushes it back. */
export const CAMERA_FAR = 400;

/**
 * How far back the camera stands so `view` fits the free part of the screen, and how far the picture
 * shifts to sit in the middle of it. size and insets in CSS px. Pure.
 */
export const frame = (viewId, { w, h }, insets, fov = 24) => {
  const v = VIEWS[viewId] || VIEWS.room;
  const { top = 0, bottom = 0, right = 0, side = 0 } = insets || {};
  const freeW = Math.max(120, w - right - side * 2);
  const freeH = Math.max(140, h - top - bottom);
  const metresHigh = Math.max(
    (v.h * h) / freeH,
    (v.w * h) / (freeW * (viewId === 'room' ? 1.05 : 0.94)),
  );
  return {
    r: metresHigh / 2 / Math.tan((fov * Math.PI) / 360),
    dx: right / 2,
    dy: (bottom - top) / 2,
  };
};

/** Drags stay inside what the room can show: [side to side, up and down] in degrees. */
export const clampLook = (viewId, az, el) => {
  const s = (VIEWS[viewId] || VIEWS.room).swing;
  const up = viewId === 'room' ? 26 : 16;
  return [Math.max(-s, Math.min(s, az)), Math.max(-14, Math.min(up, el))];
};
