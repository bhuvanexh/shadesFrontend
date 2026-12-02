import { describe, expect, it } from 'vitest';
import { PLACES } from '../markers/places';
import { NCR_NAME, chooseClusters, mergeAreas, regionOf } from './regions';

const at = (name) => {
  const p = PLACES.find(([n]) => n === name);
  return [p[1], p[2]];
};

describe('regionOf', () => {
  it('puts every curated NCR place in the region people expect', () => {
    const expected = {
      Delhi: 'Central Delhi',
      'Connaught Place': 'Central Delhi',
      'Khan Market': 'Central Delhi',
      Lodhi: 'Central Delhi',
      'Chandni Chowk': 'Central Delhi',
      'Karol Bagh': 'Central Delhi',
      Nizamuddin: 'Central Delhi',
      'Hauz Khas': 'South Delhi',
      Saket: 'South Delhi',
      Mehrauli: 'South Delhi',
      'Vasant Kunj': 'South Delhi',
      'Shahpur Jat': 'South Delhi',
      GK: 'South Delhi',
      Okhla: 'South Delhi',
      Aerocity: 'South Delhi',
      'Majnu ka Tilla': 'North Delhi',
      'North Campus': 'North Delhi',
      'Mayur Vihar': 'East Delhi',
      'Rajouri Garden': 'West Delhi',
      Dwarka: 'West Delhi',
      'Cyber Hub': 'Gurugram',
      'Golf Course Rd': 'Gurugram',
      Gurugram: 'Gurugram',
      Noida: 'Noida',
      'Film City': 'Noida',
      Indirapuram: 'Ghaziabad',
      Faridabad: 'Faridabad',
    };
    expect(Object.keys(expected).sort()).toEqual(PLACES.map(([n]) => n).sort());
    for (const [name, region] of Object.entries(expected)) {
      expect(regionOf(at(name)), name).toBe(region);
    }
  });
});

describe('mergeAreas', () => {
  const item = (title, kind = 'artist') => ({ title, kind, shade: 'music' });
  const areas = [
    {
      id: 'a',
      center: at('Connaught Place'),
      count: 276,
      locality: 'Connaught Place',
      items: [item('FKJ'), item('Mitski')],
    },
    {
      id: 'b',
      center: at('Khan Market'),
      count: 24,
      locality: 'Khan Market',
      items: [item('FKJ'), item('Beach House')],
    },
    { id: 'c', center: at('Saket'), count: 200, locality: 'Saket', items: [item('Frank Ocean')] },
    {
      id: 'd',
      center: at('Gurugram'),
      count: 141,
      locality: 'Gurugram',
      items: [item('Prateek Kuhad')],
    },
  ];

  it('merges into regions: counts add up, biggest first, named', () => {
    const regions = mergeAreas(areas, 'region');
    expect(regions.map((r) => [r.locality, r.count])).toEqual([
      ['Central Delhi', 300],
      ['South Delhi', 200],
      ['Gurugram', 141],
    ]);
    expect(regions.every((r) => r.level === 'region')).toBe(true);
    expect(regions.reduce((s, r) => s + r.count, 0)).toBe(641);
  });

  it('centres a region on its people, not on the middle of its areas', () => {
    const [central] = mergeAreas(areas, 'region');
    const cp = at('Connaught Place');
    const km = at('Khan Market');
    expect(central.center[0]).toBeGreaterThan(Math.min(cp[0], km[0]));
    // 276 of 300 people are at Connaught Place, so the centre sits close to it.
    expect(Math.abs(central.center[1] - cp[1])).toBeLessThan(Math.abs(central.center[1] - km[1]));
  });

  it('cycles through the member areas’ items without repeats, biggest area first', () => {
    const [central] = mergeAreas(areas, 'region');
    expect(central.items.map((i) => i.title)).toEqual(['FKJ', 'Mitski', 'Beach House']);
  });

  it('merges everything into one Delhi NCR label far out', () => {
    const ncr = mergeAreas(areas, 'ncr');
    expect(ncr).toHaveLength(1);
    expect(ncr[0]).toMatchObject({ id: 'n:ncr', level: 'ncr', locality: NCR_NAME, count: 641 });
    expect(ncr[0].items.map((i) => i.title)).toEqual([
      'FKJ',
      'Frank Ocean',
      'Prateek Kuhad',
      'Mitski',
      'Beach House',
    ]);
  });

  it('is empty when there are no areas', () => {
    expect(mergeAreas([], 'region')).toEqual([]);
    expect(mergeAreas(undefined, 'ncr')).toEqual([]);
  });
});

describe('chooseClusters', () => {
  const item = (title) => ({ title, kind: 'artist', shade: 'music' });
  const local = [
    {
      id: 'a',
      center: at('Connaught Place'),
      count: 276,
      locality: 'Connaught Place',
      items: [item('FKJ')],
    },
    {
      id: 'b',
      center: at('Khan Market'),
      count: 24,
      locality: 'Khan Market',
      items: [item('Mitski')],
    },
    { id: 'c', center: at('Saket'), count: 200, locality: 'Saket', items: [item('Frank Ocean')] },
    {
      id: 'd',
      center: at('Gurugram'),
      count: 141,
      locality: 'Gurugram',
      items: [item('Prateek Kuhad')],
    },
  ];
  const levels = { local, region: mergeAreas(local, 'region'), ncr: mergeAreas(local, 'ncr') };
  const box = { width: 168, height: 46, gap: 8 };
  const inView = () => true;
  // A flat map: pixels per degree is the zoom (latitude grows upwards, screen y downwards).
  const at_ = (scale) => ({
    project: ([lng, lat]) => ({ x: lng * scale, y: -lat * scale }),
    inView,
    box,
  });
  const ids = (list) => list.map((c) => c.id);

  it('keeps every local area while there is room', () => {
    expect(ids(chooseClusters(levels, at_(100000)))).toEqual(['a', 'c', 'd', 'b']);
  });

  it('merges only the areas that collide into their region', () => {
    // Connaught Place and Khan Market overlap; Saket and Gurugram still have room.
    expect(ids(chooseClusters(levels, at_(1500)))).toEqual(['r:Central Delhi', 'c', 'd']);
  });

  it('falls back to one Delhi NCR label when the biggest regions can’t all fit', () => {
    const picked = chooseClusters(levels, at_(100));
    expect(picked).toHaveLength(1);
    expect(picked[0]).toMatchObject({ id: 'n:ncr', locality: NCR_NAME, count: 641 });
  });

  it('never shows the NCR label when its centre is off screen', () => {
    const offscreen = { ...at_(100), inView: ([lng]) => lng > 77.2 };
    expect(chooseClusters(levels, offscreen).some((c) => c.id === 'n:ncr')).toBe(false);
  });

  it('shows nothing when there are no areas', () => {
    const none = { local: [], region: [], ncr: [] };
    expect(chooseClusters(none, at_(1500))).toEqual([]);
  });
});

describe('cluster bounds (Phase 20)', () => {
  it('a merged cluster carries the box around its areas', () => {
    const areas = [
      { id: 'a', center: [77.2, 28.5], count: 2, items: [] },
      { id: 'b', center: [77.3, 28.7], count: 1, items: [] },
    ];
    const [ncr] = mergeAreas(areas, 'ncr');
    expect(ncr.bounds).toEqual([
      [77.2, 28.5],
      [77.3, 28.7],
    ]);
  });
});
