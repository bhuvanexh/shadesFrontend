import { describe, expect, it } from 'vitest';
import { directionsUrl, venuePayload, venueProblem, venueReady } from './venue';

const typed = {
  name: 'Rooftop at Lado Sarai',
  address: '12 Main Rd',
  areaKey: 'delhi--saket',
  area: 'Saket',
  source: 'manual',
};

describe('event venue (Phase 14)', () => {
  it('a listed venue sends only its id', () => {
    expect(venuePayload({ venueId: 'v1', place: { name: 'Depot48' } })).toEqual({ venueId: 'v1' });
    expect(venueReady({ venueId: 'v1' })).toBe(true);
  });

  it('a typed-in venue needs a name, a full address and an area (no point → approximate)', () => {
    expect(venueReady({ place: typed })).toBe(true);
    expect(venuePayload({ place: typed })).toEqual({
      place: { name: typed.name, address: '12 Main Rd', areaKey: 'delhi--saket', source: 'manual' },
    });
    expect(venueReady({ place: { ...typed, address: ' ' } })).toBe(false);
    expect(venueProblem({ place: { ...typed, address: '' } })).toMatch(/address/);
    expect(venueReady({ place: { ...typed, areaKey: null } })).toBe(false);
    expect(venueProblem({ place: { ...typed, areaKey: null } })).toMatch(/area/);
    expect(venueProblem(null)).toMatch(/Pick the venue/);
  });

  it('a link or a pin adds the exact point', () => {
    const exact = { ...typed, lng: 77.2, lat: 28.5, source: 'link' };
    expect(venuePayload({ place: exact }).place).toMatchObject({
      lng: 77.2,
      lat: 28.5,
      source: 'link',
    });
    expect(venueReady({ place: { ...exact, areaKey: null } })).toBe(true);
  });

  it('directions: the exact spot, or the name and address when approximate', () => {
    const event = {
      venueName: 'Depot48',
      area: 'Saket',
      address: 'Mira Corporate Suites',
      location: { coordinates: [77.243, 28.5341] },
    };
    expect(directionsUrl(event)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=28.5341,77.243',
    );
    expect(directionsUrl({ ...event, approximate: true })).toBe(
      'https://www.google.com/maps/search/?api=1&query=Depot48%2C%20Mira%20Corporate%20Suites%2C%20Saket',
    );
  });
});
