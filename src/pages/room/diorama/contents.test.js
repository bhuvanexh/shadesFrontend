import { describe, expect, it } from 'vitest';
import {
  CAMERA_FAR,
  FRAMES,
  HALF,
  SLOTS,
  VIEWS,
  clampLook,
  coverCrop,
  frame,
  moodOf,
  packSheet,
  screenText,
  stock,
  ticketDate,
  upcomingPlans,
} from './contents';

const entry = (title, rank) => ({
  rank,
  item: { id: `${title}-id`, title, subtitle: '', thumbUrl: `https://x/${title}.jpg` },
});
const profile = (lists) => ({
  canViewFull: true,
  shades: Object.entries(lists).map(([shade, l]) => ({ shade, lists: l })),
});

describe('what is in the room', () => {
  it('puts the #1 song on the turntable even when an album ranks higher, and lists the names', () => {
    const room = stock(
      profile({
        music: {
          albums: [entry('Album', 1)],
          songs: [entry('Song', 2)],
          artists: [entry('FKJ', 1)],
        },
        film: { films: [entry('Her', 1)], directors: [] },
        books: { books: [], authors: [entry('Ruskin Bond', 1)] },
      }),
      null,
    );
    expect(room.music.map((m) => m.title)).toEqual(['Song', 'Album']);
    expect(room.films).toHaveLength(1);
    expect(room.names).toEqual({ films: [], books: ['Ruskin Bond'], music: ['FKJ'] });
  });
  it('shows a gated visitor the #1 of each wall only', () => {
    const room = stock(
      {
        canViewFull: false,
        roomPreview: {
          nowPlaying: { title: 'One', kind: 'song' },
          film: null,
          book: { title: 'B', kind: 'book' },
        },
      },
      null,
    );
    expect([room.music.length, room.films.length, room.books.length]).toEqual([1, 0, 1]);
  });
  it('orders upcoming plans, keeps private ones private, and dates them in IST', () => {
    const now = Date.parse('2026-12-21T06:00:00Z');
    const plans = {
      visible: true,
      items: [
        { _id: 'a', title: 'Later', startsAt: '2026-12-28T12:00:00Z' },
        { _id: 'old', title: 'Past', startsAt: '2026-12-01T12:00:00Z' },
      ],
      interested: [{ _id: 'b', title: 'Sooner', startsAt: '2026-12-22T12:00:00Z' }],
    };
    expect(upcomingPlans(plans, now).map((e) => e._id)).toEqual(['b', 'a']);
    const empty = { canViewFull: true, shades: [] };
    const as = { signedIn: true, editable: false };
    expect(screenText(stock(empty, plans, now), as)).toMatchObject({ big: 'Sooner' });
    expect(screenText(stock(empty, { visible: false }, now), as).big).toBe('Kept private');
    expect(screenText(stock(empty, null, now), { signedIn: false }).big).toBe('Sign in to see');
    // 20:00 UTC on the 21st is already the 22nd in India.
    expect(ticketDate('2026-12-21T20:00:00Z')).toBe('Tue, 22 Dec');
  });
  it('knows its moods', () => {
    expect(moodOf('rain')).toBe('rain');
    expect(moodOf('chungking')).toBe('night');
    expect(moodOf(undefined)).toBe('night');
  });
});

describe('the sheet covers are painted on', () => {
  it('packs without overlaps and inside the width', () => {
    const cells = Array.from({ length: FRAMES + SLOTS.books }, (_, i) => ({
      id: `c${i}`,
      w: 160 + (i % 3) * 60,
      h: 240 + (i % 4) * 50,
    }));
    const { rects, height } = packSheet(cells, 1024);
    const all = Object.values(rects);
    for (const [i, a] of all.entries()) {
      expect(a.x + a.w).toBeLessThanOrEqual(1024);
      expect(a.y + a.h).toBeLessThanOrEqual(height);
      for (const b of all.slice(i + 1))
        expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(
          true,
        );
    }
  });
  it('crops like object-fit: cover', () => {
    expect(coverCrop(600, 600, 200, 300)).toEqual({ sx: 100, sy: 0, sw: 400, sh: 600 });
    expect(coverCrop(200, 300, 200, 300)).toEqual({ sx: 0, sy: 0, sw: 200, sh: 300 });
  });
});

describe('the camera', () => {
  const phone = { w: 390, h: 844 };
  it('stands further back when less of the screen is free, and centres the free part', () => {
    const open = frame('books', phone, { top: 70, bottom: 100 });
    const covered = frame('books', phone, { top: 70, bottom: 520 });
    expect(covered.r).toBeGreaterThan(open.r);
    expect(covered.dy).toBe(225);
    expect(frame('films', { w: 1440, h: 900 }, { right: 460 }).dx).toBe(230);
  });
  it('fits the whole room on phones and desktop', () => {
    const visible = (size, insets) => {
      const { r } = frame('room', size, insets);
      const high = 2 * r * Math.tan((12 * Math.PI) / 180);
      return {
        w: (high * size.w) / size.h,
        h: (high * (size.h - insets.top - insets.bottom)) / size.h,
      };
    };
    for (const size of [phone, { w: 320, h: 568 }, { w: 1440, h: 900 }]) {
      const v = visible(size, { top: 100, bottom: 140 });
      // The floor's diagonal is the widest thing in the picture.
      expect(v.w).toBeGreaterThan(HALF * 2 * Math.SQRT2 * 0.99);
      expect(v.h).toBeGreaterThan(VIEWS.room.h * 0.99);
    }
  });
  it('never backs off past what the camera draws, however tall the sheet (Phase 55)', () => {
    for (const [w, h] of [
      [320, 568],
      [390, 844],
      [1366, 1366],
    ])
      expect(frame('room', { w, h }, { top: 70, bottom: h * 0.68 }).r).toBeLessThan(
        CAMERA_FAR - 20,
      );
  });
  it('keeps drags where there is something to see', () => {
    expect(clampLook('room', 90, 90)).toEqual([36, 26]);
    expect(clampLook('notes', -90, -90)).toEqual([-12, -14]);
  });
});
