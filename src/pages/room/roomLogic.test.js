import { describe, expect, it } from 'vitest';
import { roomWalls, tabFrom, tabsFor, tiltFor } from './roomLogic';

const entry = (rank, title, thumbUrl = null) => ({ rank, item: { id: title, title, thumbUrl } });

describe('roomWalls', () => {
  it('puts covers on the wall and names on plaques, in a fixed order', () => {
    const walls = roomWalls({
      canViewFull: true,
      shades: [
        {
          shade: 'film',
          lists: { films: [entry(1, 'Masaan', 'p.jpg')], directors: [entry(1, 'Neeraj Ghaywan')] },
        },
        {
          shade: 'music',
          lists: {
            artists: [entry(1, 'Kayan')],
            albums: [entry(1, 'Blonde', 'b.jpg')],
            songs: [entry(1, 'Kho Gaye')],
          },
        },
      ],
    });
    expect(walls.map((w) => [w.shade, w.look])).toEqual([
      ['music', 'crate'],
      ['film', 'posters'],
      ['books', 'shelf'],
    ]);
    expect(walls[0].covers.map((c) => c.title)).toEqual(['Blonde', 'Kho Gaye']);
    expect(walls[0].names.map((n) => n.title)).toEqual(['Kayan']);
    expect(walls[1].covers[0]).toMatchObject({ title: 'Masaan', thumbUrl: 'p.jpg', rank: 1 });
    expect(walls[2]).toMatchObject({ empty: true, add: 'Add books' });
  });

  it('shows a gated visitor only the #1 picks', () => {
    const walls = roomWalls({
      canViewFull: false,
      topItems: { film: { title: 'Masaan' }, music: null },
    });
    expect(walls[1].covers.map((c) => c.title)).toEqual(['Masaan']);
    expect(walls[0].empty).toBe(true);
  });

  it('handles no profile', () => {
    expect(roomWalls(null).every((w) => w.empty)).toBe(true);
  });
});

describe('tilt and tabs', () => {
  it('tilts the same title the same way, within ±3°', () => {
    expect(tiltFor('Masaan')).toBe(tiltFor('Masaan'));
    for (const t of ['a', 'Blonde', 'Kho Gaye Hum Kahan', '']) {
      expect(tiltFor(t)).toBeGreaterThanOrEqual(-3);
      expect(tiltFor(t)).toBeLessThanOrEqual(3);
    }
  });

  it('gives visitors two tabs and you four', () => {
    expect(tabsFor(false).map((t) => t.label)).toEqual(['Room', 'Plans']);
    expect(tabsFor(true).map((t) => t.label)).toEqual(['Room', 'Plans', 'People', 'Settings']);
    expect(tabFrom('settings', false)).toBe('');
    expect(tabFrom('settings', true)).toBe('settings');
    expect(tabFrom('nope', true)).toBe('');
  });
});
