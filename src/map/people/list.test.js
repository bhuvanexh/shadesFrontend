import { describe, expect, it } from 'vitest';
import {
  byPriority,
  chunksFor,
  decodePickItems,
  decodePicks,
  distanceKm,
  distanceText,
  filterByName,
  flatTops,
  inBounds,
  nearestTo,
  rotationIndex,
  rowLists,
} from './list';

describe('decodePicks', () => {
  it('maps each list to its titles per person', () => {
    const picks = decodePicks({
      lists: ['artists', 'albums', 'songs'],
      items: [
        ['Frank Ocean', 'artist'],
        ['Blonde', 'album'],
        ['Mitski', 'artist'],
      ],
      people: { a: [[0, 2], [1], []], b: [[], [], []] },
    });
    expect(picks.a).toEqual({ artist: ['Frank Ocean', 'Mitski'], album: ['Blonde'], song: [] });
    expect(picks.b.artist).toEqual([]);
    expect(decodePicks(null)).toEqual({});
  });
});

describe('decodePickItems (person preview, with covers)', () => {
  it('keeps each title with its kind and cover URL (null when it has none)', () => {
    const picks = decodePickItems({
      lists: ['artists', 'albums', 'songs'],
      items: [
        ['Frank Ocean', 'artist'],
        ['Blonde', 'album', 'https://coverartarchive.org/release/x/1-250.jpg'],
      ],
      people: { a: [[0], [1], []] },
    });
    expect(picks.a.album).toEqual([
      { title: 'Blonde', kind: 'album', cover: 'https://coverartarchive.org/release/x/1-250.jpg' },
    ]);
    expect(picks.a.artist).toEqual([{ title: 'Frank Ocean', kind: 'artist', cover: null }]);
    expect(picks.a.song).toEqual([]);
    expect(decodePickItems(undefined)).toEqual({});
  });

  it('flattens in rotation order like plain titles do', () => {
    const picks = decodePickItems({
      lists: ['artists', 'albums', 'songs'],
      items: [
        ['FKJ', 'artist'],
        ['Blonde', 'album', 'u'],
      ],
      people: { a: [[0], [1], []] },
    });
    expect(flatTops(picks.a, 'music').map((e) => e.title)).toEqual(['Blonde', 'FKJ']);
  });
});

describe('rotating rows', () => {
  it('rotates albums → artists → songs, skipping empty lists', () => {
    expect(rowLists({ artist: ['FKJ'], album: ['Blonde'], song: [] }, 'music')).toEqual([
      'album',
      'artist',
    ]);
    expect(rowLists(undefined, 'music')).toEqual([]);
  });
  it('flattens every list into one ordered array, for a one-line preview summary', () => {
    expect(flatTops({ artist: ['FKJ', 'Mitski'], album: ['Blonde'], song: [] }, 'music')).toEqual([
      'Blonde',
      'FKJ',
      'Mitski',
    ]);
    expect(flatTops({ film: ['Paris, Texas'], director: [] }, 'film')).toEqual(['Paris, Texas']);
    expect(flatTops(undefined, 'music')).toEqual([]);
    expect(flatTops({ book: ['Dune'] }, 'unknown-shade')).toEqual([]);
  });
  it('starts each person at a stable random list, then steps in order', () => {
    const start = rotationIndex('person-1', 0, 3);
    expect(rotationIndex('person-1', 0, 3)).toBe(start);
    expect(rotationIndex('person-1', 1, 3)).toBe((start + 1) % 3);
    expect(rotationIndex('person-1', 5, 0)).toBe(0);
    const starts = new Set(
      // ids made one after another, like ObjectIds (only the last characters differ)
      Array.from(
        { length: 30 },
        (_, i) => `6b056b46abf3059386eb1c${String(i).padStart(2, '0')}`,
      ).map((id) => rotationIndex(id, 0, 3)),
    );
    expect(starts.size).toBe(3); // rows start on albums, artists and songs alike
  });
});

describe('inBounds', () => {
  const saket = { lng: 77.21, lat: 28.52 };
  it('keeps points inside the view', () => {
    expect(inBounds([77, 28, 77.5, 29])(saket)).toBe(true);
    expect(inBounds([77.3, 28, 77.5, 29])(saket)).toBe(false);
    expect(inBounds([77, 28.6, 77.5, 29])(saket)).toBe(false);
  });
  it('handles a view across the antimeridian and no bounds', () => {
    expect(inBounds([170, -10, -170, 10])({ lng: 179, lat: 0 })).toBe(true);
    expect(inBounds([170, -10, -170, 10])({ lng: 0, lat: 0 })).toBe(false);
    expect(inBounds(null)(saket)).toBe(true);
  });
});

describe('near me', () => {
  it('measures distance in km', () => {
    // Saket → Connaught Place is about 12 km.
    const km = distanceKm({ lng: 77.21, lat: 28.52 }, { lng: 77.22, lat: 28.63 });
    expect(km).toBeGreaterThan(11);
    expect(km).toBeLessThan(13.5);
  });
  it('sorts everyone but me by distance', () => {
    const me = { id: 'me', lng: 77.21, lat: 28.52 };
    const far = { id: 'far', lng: 77.33, lat: 28.57 };
    const near = { id: 'near', lng: 77.215, lat: 28.525 };
    const out = nearestTo([far, me, near], me);
    expect(out.map((p) => p.id)).toEqual(['near', 'far']);
    expect(out[0].km).toBeLessThan(1);
  });
  it('words distances approximately', () => {
    expect(distanceText(0.4)).toBe('< 1 km');
    expect(distanceText(2.6)).toBe('~3 km');
  });
});

describe('search', () => {
  const people = [
    { username: 'shades_demo_admin' },
    { username: 'Aanya.Nights' },
    { username: 'zoya.reads' },
  ];
  it('matches usernames anywhere in the name, ignoring case and a leading @', () => {
    expect(filterByName(people, 'admin').map((p) => p.username)).toEqual(['shades_demo_admin']);
    expect(filterByName(people, '@AANYA').map((p) => p.username)).toEqual(['Aanya.Nights']);
    expect(filterByName(people, 'ya.n').map((p) => p.username)).toEqual(['Aanya.Nights']);
    expect(filterByName(people, 'nobody')).toEqual([]);
  });
  it('treats an empty or blank search as no filter', () => {
    expect(filterByName(people, '')).toBe(people);
    expect(filterByName(people, '  @ ')).toBe(people);
  });
});

describe('ordering and chunks', () => {
  it('puts me first, then by priority', () => {
    const rows = [
      { id: 'b', priority: 0.5 },
      { id: 'me', priority: 0.9 },
      { id: 'a', priority: 0.1 },
    ];
    expect(rows.sort(byPriority('me')).map((r) => r.id)).toEqual(['me', 'a', 'b']);
  });
  it('lists the 100-row chunks a visible range touches', () => {
    expect(chunksFor(0, 12)).toEqual([0]);
    expect(chunksFor(95, 110)).toEqual([0, 1]);
  });
});
