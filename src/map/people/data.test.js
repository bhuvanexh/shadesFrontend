import { describe, expect, it } from 'vitest';
import {
  decodeAreas,
  decodeDots,
  inShade,
  peopleGeoJSON,
  pillItem,
  placeLabels,
  stablePriority,
  ringOf,
  withAreaFaces,
} from './data';

const payload = {
  v: 1,
  shade: 'all',
  shades: ['music', 'film', 'books'],
  items: [
    ['Prateek Kuhad', 'artist'],
    ['Masaan', 'film'],
  ],
  localities: ['Saket', 'Noida'],
  areas: ['8661a0000ffffff'],
  people: [
    ['a1', 'riya', 'av03', 77.2, 28.5, 0b011, [0, 1, -1], 7, 0, 'she/her', 0, 0],
    ['b2', 'kabir', 'av04', 77.3, 28.6, 0b010, [-1, 1, -1], 0, 1, '', 1, 0],
  ],
};

describe('decodeDots', () => {
  const [riya, kabir] = decodeDots(payload);

  it('expands rows into people', () => {
    expect(riya).toMatchObject({
      id: 'a1',
      username: 'riya',
      avatarId: 'av03',
      lng: 77.2,
      lat: 28.5,
      shades: ['music', 'film'],
      founding: 7,
      guest: false,
      pronouns: 'she/her',
      locality: 'Saket',
      area: '8661a0000ffffff',
    });
    expect(riya.tops).toEqual({
      music: { title: 'Prateek Kuhad', kind: 'artist', shade: 'music' },
      film: { title: 'Masaan', kind: 'film', shade: 'film' },
      books: null,
    });
    expect(kabir).toMatchObject({ shades: ['film'], guest: true, locality: 'Noida', founding: 0 });
  });

  it('tolerates an empty or missing payload', () => {
    expect(decodeDots(null)).toEqual([]);
    expect(decodeDots({ people: [] })).toEqual([]);
  });

  it('filters by shade and picks the pill item', () => {
    expect([riya, kabir].filter(inShade('music')).map((p) => p.username)).toEqual(['riya']);
    expect([riya, kabir].filter(inShade('all'))).toHaveLength(2);
    expect(pillItem(riya, 'film').title).toBe('Masaan');
    expect(pillItem(riya, 'all').title).toBe('Prateek Kuhad'); // music first
    expect(pillItem(kabir, 'all').title).toBe('Masaan');
    expect(pillItem(kabir, 'books')).toBeNull();
  });
});

describe('stablePriority', () => {
  it('is stable per id, in [0, 1), and spreads ids out', () => {
    expect(stablePriority('a1')).toBe(stablePriority('a1'));
    const values = Array.from({ length: 500 }, (_, i) => stablePriority(`id${i}`));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
    expect(new Set(values).size).toBe(500);
  });
});

describe('peopleGeoJSON', () => {
  it('marks your own dot and puts it first; founding dots are flagged', () => {
    const fc = peopleGeoJSON(decodeDots(payload), { selfId: 'b2' });
    expect(fc.features).toHaveLength(2);
    const [riya, kabir] = fc.features.map((f) => f.properties);
    expect(riya).toMatchObject({ self: false, founding: true });
    expect(kabir).toMatchObject({ self: true, founding: false, priority: -1 });
    expect(fc.features[0].geometry.coordinates).toEqual([77.2, 28.5]);
  });
});

describe('decodeAreas', () => {
  it('maps item indexes to items', () => {
    const [area] = decodeAreas({
      items: [['Mitski', 'artist']],
      areas: [{ id: 'x', center: [77, 28], count: 3, locality: 'Saket', items: [0] }],
    });
    expect(area.items).toEqual([{ title: 'Mitski', kind: 'artist', shade: 'music' }]);
  });
});

describe('placeLabels', () => {
  const box = { width: 100, height: 40, gap: 0 };

  it('places the biggest groups first and never overlaps', () => {
    const placed = placeLabels(
      [
        { id: 'small', count: 2, x: 105, y: 100 },
        { id: 'big', count: 9, x: 100, y: 100 },
        { id: 'far', count: 1, x: 400, y: 100 },
      ],
      box,
      20,
    );
    expect(placed.map((p) => p.id)).toEqual(['big', 'far']);
  });

  it('respects the cap', () => {
    const many = Array.from({ length: 50 }, (_, i) => ({ id: i, count: i, x: i * 200, y: 50 }));
    expect(placeLabels(many, box, 20)).toHaveLength(20);
  });
});

describe('withMatchPriority', () => {
  it('puts scored people first, best match first; unscored keep their order', async () => {
    const { withMatchPriority } = await import('./data');
    const people = [
      { id: 'a', priority: 0.2 },
      { id: 'b', priority: 0.1 },
      { id: 'c', priority: 0.5 },
      { id: 'd', priority: 0.3 },
    ];
    const out = withMatchPriority(people, { a: 40, c: 90, d: null });
    const order = [...out].sort((x, y) => x.priority - y.priority).map((p) => p.id);
    expect(order).toEqual(['c', 'a', 'b', 'd']);
    expect(out.find((p) => p.id === 'c').match).toBe(90);
    expect(withMatchPriority(people, {})).toEqual(people);
  });
});

describe('ringOf and faces (Phase 38a)', () => {
  const p = (id, shades, extra = {}) => ({ id, shades, avatarId: 'av01', priority: 0.5, ...extra });
  it('rings your own dot as self, else the active shade, else the first filled shade', () => {
    expect(ringOf(p('me', ['music']), 'all', 'me')).toBe('self');
    expect(ringOf(p('a', ['music', 'books']), 'books', 'me')).toBe('books');
    expect(ringOf(p('a', ['books', 'film']), 'all', 'me')).toBe('film');
  });
  it('puts avatarId and ring on each dot', () => {
    const fc = peopleGeoJSON([p('a', ['film'], { lng: 77, lat: 28, avatarId: 'av07' })], {
      shade: 'all',
    });
    expect(fc.features[0].properties).toMatchObject({ avatarId: 'av07', ring: 'film' });
  });
  it('gives each area up to N faces, label order first', () => {
    const people = [
      p('a', ['music'], { area: 'x', avatarId: 'av02', priority: 0.9 }),
      p('b', ['music'], { area: 'x', avatarId: 'av03', priority: 0.1 }),
      p('c', ['music'], { area: 'x', avatarId: 'av04', priority: 0.5 }),
      p('d', ['music'], { area: 'y', avatarId: 'av05' }),
    ];
    const out = withAreaFaces([{ id: 'x' }, { id: 'y' }, { id: 'z' }], people, 2);
    expect(out.map((a) => a.faces)).toEqual([['av03', 'av04'], ['av05'], []]);
  });
});
