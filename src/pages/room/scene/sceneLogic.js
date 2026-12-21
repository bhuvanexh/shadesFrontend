import { roomWalls } from '../roomLogic';
import { SLOTS, ZONES } from './slots';

// The room scene (Phase 45, spec §8): which of a person's things go in which slot of the room.
// Pure; unit-tested. Books stand on the shelf, films are the posters, music fills the record player,
// the crate and the album shelf; artists, directors and authors are name plaques; upcoming plans are
// tickets on the corkboard and the next one is on the monitor.

const slotsOf = (kind) => SLOTS.filter((s) => s.kind === kind);
const byId = Object.fromEntries(SLOTS.map((s) => [s.id, s]));

const place = (slot, thing, extra = {}) => ({ slot, ...thing, ...extra });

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

/**
 * profile: GET /users/:username; plans: GET /users/:username/plans (or null).
 * → { things: [{ slot, kind, key, title, subtitle, thumbUrl, item, shade }], more: { shade: n },
 *     plans: { next, tickets, hidden }, empty: { books, film, music } }
 */
export const furnish = (profile, plans, now = Date.now()) => {
  const walls = Object.fromEntries(roomWalls(profile).map((w) => [w.shade, w]));
  const things = [];
  const more = {};

  // The shelf: books face out, authors on the shelf plaques.
  const books = walls.books.covers;
  slotsOf('book').forEach(
    (slot, i) => books[i] && things.push(place(slot, books[i], { kind: 'cover', shade: 'books' })),
  );
  more.books = Math.max(0, books.length - slotsOf('book').length);
  ['plaque-book-1', 'plaque-book-2', 'plaque-book-3'].forEach((id, i) => {
    const n = walls.books.names[i];
    if (n) things.push(place(byId[id], n, { kind: 'plaque', shade: 'books' }));
  });

  // The poster wall: films, and the first director on the plaque.
  const films = walls.film.covers;
  slotsOf('poster').forEach(
    (slot, i) => films[i] && things.push(place(slot, films[i], { kind: 'cover', shade: 'film' })),
  );
  more.film = Math.max(0, films.length - slotsOf('poster').length);
  if (walls.film.names[0])
    things.push(place(byId['plaque-film'], walls.film.names[0], { kind: 'plaque', shade: 'film' }));

  // Music: the #1 song (or album) on the record player, the next in the crate, then the shelf.
  const music = [...walls.music.covers].sort(
    (a, b) =>
      (a.key.startsWith('songs:') ? 0 : 1) - (b.key.startsWith('songs:') ? 0 : 1) ||
      a.rank - b.rank,
  );
  const musicSlots = [byId['now-playing'], byId['crate-front'], ...slotsOf('album')];
  musicSlots.forEach(
    (slot, i) => music[i] && things.push(place(slot, music[i], { kind: 'cover', shade: 'music' })),
  );
  more.music = Math.max(0, music.length - musicSlots.length);
  if (walls.music.names[0])
    things.push(
      place(byId['plaque-music'], walls.music.names[0], { kind: 'plaque', shade: 'music' }),
    );

  const upcoming = upcomingPlans(plans, now);
  return {
    things,
    more,
    nowPlaying: Boolean(music[0]),
    plans: {
      hidden: Boolean(plans && !plans.visible),
      next: upcoming[0] || null,
      tickets: upcoming
        .slice(0, slotsOf('ticket').length)
        .map((e, i) => ({ slot: slotsOf('ticket')[i], event: e })),
    },
    empty: { books: walls.books.empty, film: walls.film.empty, music: walls.music.empty },
  };
};

/**
 * The transform that brings a zone to fill the viewport. Sizes in CSS px; the stage is the room at
 * stageW × stageH. → { x, y, scale } for `translate(x, y) scale(scale)` with origin 0 0.
 */
export const zoomTo = (zone, stage, view, fill = 0.92) => {
  const k = stage.w / 2400;
  const zw = zone.w * k;
  const zh = zone.h * k;
  const scale = Math.min(view.w / zw, view.h / zh) * fill;
  return {
    scale,
    x: view.w / 2 - (zone.x * k + zw / 2) * scale,
    y: view.h / 2 - (zone.y * k + zh / 2) * scale,
  };
};

/** The zone a slot belongs to (for "tap a cover in the overview → walk up to it"). */
export const zoneOfSlot = (slot) =>
  Object.entries(ZONES).find(
    ([, z]) => slot.x >= z.x && slot.x <= z.x + z.w && slot.y >= z.y && slot.y <= z.y + z.h,
  )?.[0] || null;

/** Where the overview starts on a phone: centred on the desk and window. */
export const startScroll = (stageW, viewW) =>
  Math.max(0, Math.round(stageW * (1248 / 2400) - viewW / 2));
/** The URL chooses a place; visitors' permissions still come from tabFrom and the API. */
export const sectionZone = (section) =>
  ({ plans: 'board', people: 'desk', settings: 'door' })[section] || null;

/** Gentle pointer/scroll camera rotation, never enough to disrupt hit targets. */
export const parallax = (x, y) => {
  const clamp = (n) => (Number.isFinite(n) ? Math.max(-1, Math.min(1, n)) : 0);
  const clean = (n) => (Object.is(n, -0) ? 0 : n);
  return [clean(-clamp(y) * 1.2), clean(clamp(x) * 1.8)];
};
