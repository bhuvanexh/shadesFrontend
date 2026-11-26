import { describe, expect, it } from 'vitest';
import { byDistance, kmText, kmTo, nearMeFrame } from './nearby';
import { groupByVenue } from './venues';
import { icsFor, icsName } from './calendar';

const me = { lng: 77.2066, lat: 28.5245 }; // Saket
const ev = (id, lng, lat, over = {}) => ({
  id,
  title: id,
  startsAt: '2026-11-26T14:00:00.000Z',
  endsAt: '2026-11-26T16:00:00.000Z',
  location: { type: 'Point', coordinates: [lng, lat] },
  ...over,
});

describe('near me', () => {
  const saketCafe = ev('saket-cafe', 77.21, 28.527);
  const hauzKhas = ev('hauz-khas', 77.1947, 28.5535);
  const noida = ev('noida', 77.326, 28.57);
  const mumbai = ev('mumbai', 72.88, 19.08);

  it('sorts by distance and words it simply', () => {
    expect(byDistance([noida, hauzKhas, saketCafe], me).map((e) => e.id)).toEqual([
      'saket-cafe',
      'hauz-khas',
      'noida',
    ]);
    expect(kmTo(me, hauzKhas.location.coordinates)).toBeGreaterThan(3);
    expect(kmText(0.43)).toBe('450 m');
    expect(kmText(2.44)).toBe('2.4 km');
    expect(kmText(18.4)).toBe('18 km');
  });

  it('frames you and the two nearest events', () => {
    const { bounds, nearest } = nearMeFrame([noida, hauzKhas, saketCafe, mumbai], me);
    expect(nearest.map((e) => e.id)).toEqual(['saket-cafe', 'hauz-khas']);
    expect(bounds[0][0]).toBeCloseTo(77.1947);
    expect(bounds[1][1]).toBeCloseTo(28.5535);
  });

  it('with nothing within 25 km, frames the single nearest so there is something to see', () => {
    const { nearest } = nearMeFrame([mumbai], me);
    expect(nearest.map((e) => e.id)).toEqual(['mumbai']);
    expect(nearMeFrame([], me)).toEqual({ bounds: null, nearest: [] });
  });
});

describe('same venue', () => {
  it('puts events within 30 m on one sign, live first then soonest', () => {
    const now = new Date('2026-11-26T14:30:00.000Z');
    const later = ev('later', 77.1947, 28.5535, {
      startsAt: '2026-11-26T17:00:00.000Z',
      endsAt: '2026-11-26T19:00:00.000Z',
    });
    const live = ev('live', 77.19471, 28.55351); // ~1 m away
    const across = ev('across-town', 77.21, 28.527, {
      startsAt: '2026-11-26T18:00:00.000Z',
      endsAt: '2026-11-26T20:00:00.000Z',
    });
    const groups = groupByVenue([later, across, live], { now });
    expect(groups.map((g) => g.events.map((e) => e.id))).toEqual([
      ['live', 'later'],
      ['across-town'],
    ]);
  });

  it('keeps events 100 m apart separate', () => {
    const a = ev('a', 77.1947, 28.5535);
    const b = ev('b', 77.1957, 28.5535); // ~98 m east
    expect(groupByVenue([a, b])).toHaveLength(2);
  });
});

describe('add to calendar', () => {
  it('writes a valid single-event calendar with escaped text', () => {
    const ics = icsFor(
      {
        id: 'abc_20261126',
        title: 'Jazz, chai; and more',
        description: 'Line one\nLine two',
        venueName: 'Depot48',
        area: 'Hauz Khas',
        startsAt: '2026-11-26T14:00:00.000Z',
        endsAt: '2026-11-26T16:30:00.000Z',
      },
      { url: 'https://shades.example/e/abc_20261126', now: new Date('2026-11-25T00:00:00Z') },
    );
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20261126T140000Z');
    expect(ics).toContain('DTEND:20261126T163000Z');
    expect(ics).toContain('SUMMARY:Jazz\\, chai\\; and more');
    expect(ics).toContain('LOCATION:Depot48\\, Hauz Khas');
    expect(ics).toContain('Line one\\nLine two');
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
    expect(icsName('Rooftop Jam!')).toBe('rooftop-jam.ics');
  });
});
