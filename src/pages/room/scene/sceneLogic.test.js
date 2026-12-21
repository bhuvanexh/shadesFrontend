import { describe, expect, it } from 'vitest';
import { furnish, startScroll, upcomingPlans, zoneOfSlot, zoomTo } from './sceneLogic';
import { SLOTS } from './slots';
import { parallax, sectionZone } from './sceneLogic';

const item = (kind, n) => ({
  id: `${kind}-${n}`,
  kind,
  title: `${kind} ${n}`,
  thumbUrl: `https://x/${kind}${n}.jpg`,
});
const list = (kind, n) =>
  Array.from({ length: n }, (_, i) => ({ rank: i + 1, item: item(kind, i + 1) }));
const profile = (lists) => ({
  canViewFull: true,
  shades: [
    {
      shade: 'books',
      lists: { books: list('book', lists.books || 0), authors: list('author', lists.authors || 0) },
    },
    {
      shade: 'film',
      lists: { films: list('film', lists.films || 0), directors: list('director', 1) },
    },
    {
      shade: 'music',
      lists: {
        albums: list('album', lists.albums || 0),
        songs: list('song', lists.songs || 0),
        artists: list('artist', 2),
      },
    },
  ],
});

describe('furnishing the room', () => {
  it('books go on the shelf, the rest is counted; authors get plaques', () => {
    const room = furnish(profile({ books: 20, authors: 4 }), null);
    const books = room.things.filter((t) => t.shade === 'books' && t.kind === 'cover');
    expect(books).toHaveLength(18);
    expect(books[0].slot.id).toBe('book-1');
    expect(room.more.books).toBe(2);
    expect(room.things.filter((t) => t.kind === 'plaque' && t.shade === 'books')).toHaveLength(3);
  });
  it('the #1 song plays on the record player, then the crate, then the album shelf', () => {
    const room = furnish(profile({ albums: 3, songs: 2 }), null);
    const music = room.things.filter((t) => t.shade === 'music' && t.kind === 'cover');
    expect(music.map((t) => t.slot.id)).toEqual([
      'now-playing',
      'crate-front',
      'album-1',
      'album-2',
      'album-3',
    ]);
    expect(music[0].title).toBe('song 1');
    expect(room.nowPlaying).toBe(true);
  });
  it('an empty room says which walls are empty', () => {
    const room = furnish({ canViewFull: true, shades: [] }, null);
    expect(room.things).toEqual([]);
    expect(room.empty).toEqual({ books: true, film: true, music: true });
    expect(room.nowPlaying).toBe(false);
  });
  it('plans: upcoming only, soonest first, going before a duplicate interested', () => {
    const now = Date.UTC(2026, 11, 20);
    const ev = (id, days) => ({
      _id: id,
      title: id,
      startsAt: new Date(now + days * 864e5).toISOString(),
    });
    const plans = {
      visible: true,
      items: [ev('b', 3), ev('old', -5)],
      interested: [ev('a', 1), ev('b', 3)],
    };
    expect(upcomingPlans(plans, now).map((e) => e._id)).toEqual(['a', 'b']);
    const room = furnish(profile({}), plans, now);
    expect(room.plans.next._id).toBe('a');
    expect(room.plans.tickets.map((t) => t.slot.id)).toEqual(['ticket-1', 'ticket-2']);
    expect(furnish(profile({}), { visible: false }, now).plans).toMatchObject({
      hidden: true,
      next: null,
    });
  });
});

describe('the camera', () => {
  it('zooms a zone to fill the view, centred', () => {
    const z = { x: 0, y: 0, w: 1200, h: 675 };
    const t = zoomTo(z, { w: 2400, h: 1350 }, { w: 1200, h: 675 }, 1);
    expect(t.scale).toBeCloseTo(1);
    expect(t.x).toBeCloseTo(0);
    expect(t.y).toBeCloseTo(0);
  });
  it('every slot belongs to a zone; phones start at the desk', () => {
    for (const s of SLOTS) expect(zoneOfSlot(s)).not.toBeNull();
    expect(startScroll(924, 390)).toBe(Math.round(924 * 0.52 - 195));
    expect(startScroll(300, 390)).toBe(0);
  });
  it('moves deep links to their corresponding furniture', () => {
    expect(sectionZone('plans')).toBe('board');
    expect(sectionZone('people')).toBe('desk');
    expect(sectionZone('settings')).toBe('door');
    expect(sectionZone('')).toBeNull();
  });
  it('clamps camera motion and keeps invalid pointer values still', () => {
    expect(parallax(100, -100)).toEqual([1.2, 1.8]);
    expect(parallax(-100, 100)).toEqual([-1.2, -1.8]);
    expect(parallax(NaN, Infinity)).toEqual([0, 0]);
  });
});
