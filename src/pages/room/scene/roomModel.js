import { roomWalls } from '../roomLogic';

// The room in 3D (Phases 48–49, spec §8). Pure helpers, unit-tested: what stands where, and where
// the camera goes. The room is a box of flat CSS planes (four walls, floor, ceiling); the camera is
// one transform on the world. Units are CSS px at depth 0.
//
//   x → east, y ↓ (floor at +H/2), z → south. North: the window and the desk. East: the posters
//   and the bed. South: the music corner and the door. West: the bookcase.
//
// Phase 49: the camera has a real position and it always stays inside the room. A turn moves that
// position in a straight line and turns on the spot, and a box is convex, so no path leaves it.

export const ROOM = Object.freeze({ W: 1200, D: 1400, H: 1200 });
/** How close the camera may come to a wall. */
export const MARGIN = 80;

/** Each wall: which way the camera looks to face it, and its width (u runs left → right). */
export const WALLS3D = Object.freeze({
  n: { yaw: 0, width: ROOM.W },
  e: { yaw: 90, width: ROOM.D },
  s: { yaw: 180, width: ROOM.W },
  w: { yaw: 270, width: ROOM.D },
});

/**
 * Camera spots: a rectangle on a wall (centre u, v; size w, h) that the camera frames. The four
 * `ring` spots are what a swipe turns between; the others are "walk up to it" spots.
 */
export const SPOTS = Object.freeze({
  room: {
    wall: 'n',
    u: 600,
    v: 620,
    w: 1200,
    h: 1100,
    ring: 0,
    pitch: 2,
    label: 'The desk and window',
  },
  posters: {
    wall: 'e',
    u: 700,
    v: 560,
    w: 1000,
    h: 760,
    ring: 1,
    pitch: 2,
    label: 'The poster wall',
  },
  corner: {
    wall: 's',
    u: 600,
    v: 660,
    w: 1200,
    h: 1100,
    ring: 2,
    pitch: 2,
    label: 'Music and the door',
  },
  shelf: { wall: 'w', u: 700, v: 690, w: 940, h: 1000, ring: 3, label: 'The bookcase' },
  desk: { wall: 'n', u: 600, v: 770, w: 640, h: 460, label: 'The desk' },
  board: { wall: 'n', u: 1040, v: 440, w: 280, h: 360, label: 'The corkboard' },
  phone: { wall: 'n', u: 790, v: 800, w: 280, h: 230, label: 'Your phone' },
  music: { wall: 's', u: 350, v: 760, w: 600, h: 720, label: 'The music corner' },
  door: { wall: 's', u: 800, v: 760, w: 560, h: 900, label: 'The door' },
});
export const RING = Object.freeze(['room', 'posters', 'corner', 'shelf']);

/** The ring spot of the wall a spot is on. */
export const ringOf = (spotId) => RING.find((r) => SPOTS[r].wall === SPOTS[spotId]?.wall) || 'room';

/** Swipe/arrow: the next ring spot to the right (dir 1) or left (dir −1). */
export const turn = (spotId, dir) => {
  const i = RING.indexOf(ringOf(spotId));
  return RING[(i + dir + RING.length) % RING.length];
};

/** URL section → spot. */
export const SECTION_SPOT = Object.freeze({ plans: 'board', people: 'phone', settings: 'door' });

/** A point on a wall (u, v in wall px) in world coordinates. */
export const wallPoint = (wall, u, v) => {
  const { W, D, H } = ROOM;
  const y = v - H / 2;
  if (wall === 'n') return [u - W / 2, y, -D / 2];
  if (wall === 'e') return [W / 2, y, u - D / 2];
  if (wall === 's') return [W / 2 - u, y, D / 2];
  return [-W / 2, y, D / 2 - u];
};
/** The way into the room from each wall. */
const NORMAL = { n: [0, 0, 1], e: [-1, 0, 0], s: [0, 0, -1], w: [1, 0, 0] };

/** Keeps a camera position inside the room, MARGIN px from every wall (height is left alone). */
export const clampInside = ([x, y, z]) => {
  const cx = ROOM.W / 2 - MARGIN;
  const cz = ROOM.D / 2 - MARGIN;
  return [Math.max(-cx, Math.min(cx, x)), y, Math.max(-cz, Math.min(cz, z))];
};
export const isInside = ([x, , z]) =>
  Math.abs(x) <= ROOM.W / 2 - MARGIN + 1e-6 && Math.abs(z) <= ROOM.D / 2 - MARGIN + 1e-6;

/** The perspective (focal length in px): wide on phones (a tall view), a natural lens on desktop. */
export const perspectiveFor = (view) =>
  Math.round(view.w < 720 ? Math.min(view.h * 0.85, view.w * 1.1) : view.h * 0.95);

/**
 * The camera for a spot in a view ({ w, h } of the free area, CSS px).
 * → { P, yaw, pitch, pos: [x, y, z] }. It stands back from the spot until the spot fits (`fill`
 * leaves a margin; default by screen size), but never further than the room allows.
 */
export const cameraFor = (spotId, view, fill) => {
  const spot = SPOTS[spotId] || SPOTS.room;
  if (fill == null) fill = view.w < 720 ? 0.94 : RING.includes(spotId) ? 0.86 : 0.7;
  const P = perspectiveFor(view);
  const d = Math.max(170, (spot.w * P) / (view.w * fill), (spot.h * P) / (view.h * fill));
  const t = wallPoint(spot.wall, spot.u, spot.v);
  const n = NORMAL[spot.wall];
  const pos = clampInside([t[0] + n[0] * d, t[1], t[2] + n[2] * d]).map(Math.round);
  return { P, yaw: WALLS3D[spot.wall].yaw, pitch: spot.pitch || 0, pos };
};

/** The yaw closest to `prev` that faces the same way as `target` (so turns take the short way). */
export const nearestYaw = (prev, target) => prev + ((((target - prev) % 360) + 540) % 360) - 180;

/** The world transform for a camera. `extraYaw` follows a finger while dragging (a look, in place). */
export const cameraTransform = ({ P, yaw, pitch, pos }, extraYaw = 0) =>
  `translateZ(${P}px) rotateX(${-pitch}deg) rotateY(${yaw + extraYaw}deg) ` +
  `translate3d(${-pos[0]}px, ${-pos[1]}px, ${-pos[2]}px)`;

/** Which wall is behind the camera (its furniture is hidden so nothing stands in front of the lens). */
export const behind = (wall) => ({ n: 's', s: 'n', e: 'w', w: 'e' })[wall];

/** A swipe: enough sideways travel, quick or long enough, and more sideways than up/down. */
export const swipeDir = (dx, dy, ms) => {
  if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.2) return 0;
  if (Math.abs(dx) < 80 && ms > 600) return 0;
  return dx < 0 ? 1 : -1;
};

const IST = { timeZone: 'Asia/Kolkata' };
/** "Sat 27 Dec" in IST. */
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

export const ROOM_LIMITS = Object.freeze({ books: 15, films: 8, records: 4, tickets: 4 });

/**
 * What's in the room. profile: GET /users/:username; plans: GET /users/:username/plans (or null).
 * Music: the #1 song (else album) is on the turntable, the next ones on the record shelf.
 */
export const stock = (profile, plans, now = Date.now()) => {
  const walls = Object.fromEntries(roomWalls(profile).map((w) => [w.shade, w]));
  const music = [...walls.music.covers].sort(
    (a, b) =>
      (a.key.startsWith('songs:') ? 0 : 1) - (b.key.startsWith('songs:') ? 0 : 1) ||
      a.rank - b.rank,
  );
  const tag = (shade) => (c) => ({ ...c, shade });
  const books = walls.books.covers.map(tag('books'));
  const films = walls.film.covers.map(tag('film'));
  const tracks = music.map(tag('music'));
  const upcoming = upcomingPlans(plans, now);
  return {
    books: books.slice(0, ROOM_LIMITS.books),
    authors: walls.books.names.slice(0, 3).map(tag('books')),
    films: films.slice(0, ROOM_LIMITS.films),
    directors: walls.film.names.slice(0, 2).map(tag('film')),
    nowPlaying: tracks[0] || null,
    records: tracks.slice(1, 1 + ROOM_LIMITS.records),
    artists: walls.music.names.slice(0, 2).map(tag('music')),
    more: {
      books: Math.max(0, books.length - ROOM_LIMITS.books),
      film: Math.max(0, films.length - ROOM_LIMITS.films),
      music: Math.max(0, tracks.length - 1 - ROOM_LIMITS.records),
    },
    empty: { books: walls.books.empty, film: walls.film.empty, music: walls.music.empty },
    plans: {
      hidden: Boolean(plans && !plans.visible),
      next: upcoming[0] || null,
      tickets: upcoming.slice(0, ROOM_LIMITS.tickets),
    },
  };
};

/** Decorative spines that fill a shelf around the real books (stable per slot, never content). */
export const SPINE_COLOURS = Object.freeze([
  '#7a4b3a',
  '#3f5a6b',
  '#8a7340',
  '#4c3f63',
  '#5e6e48',
  '#6b3b4c',
  '#2f4a4a',
]);
/** How many spines fit in the width left on a shelf row (about 25 px each). */
export const spineCount = (freeWidth) => Math.max(0, Math.floor(freeWidth / 25));
export const spines = (count, seed = 0) =>
  Array.from({ length: Math.max(0, count) }, (_, i) => {
    const n = (i * 7 + seed * 3) % 11;
    return {
      colour: SPINE_COLOURS[(i + seed) % SPINE_COLOURS.length],
      width: 16 + (n % 4) * 4,
      height: 130 + (n % 5) * 12,
      lean: i % 5 === 4 ? -6 : 0,
    };
  });
