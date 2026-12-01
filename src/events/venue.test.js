import { describe, expect, it } from 'vitest';
import { directionsUrl, venuePayload, venueProblem, venueReady } from './venue';

const typed = {
  name: 'Rooftop at Lado Sarai',
  address: '12 Main Rd',
  area: 'Saket, New Delhi',
  source: 'manual',
};

describe('event venue (Phase 14)', () => {
  it('a listed venue sends its id, with the address typed beside it', () => {
    const listed = {
      venueId: 'v1',
      place: { name: 'Depot48', address: ' Mira Suites ', area: 'Saket' },
    };
    expect(venuePayload(listed)).toEqual({
      venueId: 'v1',
      place: { name: 'Depot48', address: 'Mira Suites', area: 'Saket' },
    });
    expect(venueReady(listed)).toBe(true);
    // The address is still required for a submitter (an admin may leave it).
    expect(venueReady({ venueId: 'v1', place: { name: 'Depot48', address: '' } })).toBe(false);
    expect(venueReady({ venueId: 'v1' }, { admin: true })).toBe(true);
  });

  it('a typed-in venue needs a name, a full address and an area as text; nothing else', () => {
    expect(venueReady({ place: typed })).toBe(true);
    expect(venuePayload({ place: typed })).toEqual({
      place: {
        name: typed.name,
        address: '12 Main Rd',
        area: 'Saket, New Delhi',
        source: 'manual',
      },
    });
    // Our area list is an optional extra: sent when picked.
    expect(venuePayload({ place: { ...typed, areaKey: 'delhi--saket' } }).place.areaKey).toBe(
      'delhi--saket',
    );
    expect(venueReady({ place: { ...typed, address: ' ' } })).toBe(false);
    expect(venueProblem({ place: { ...typed, address: '' } })).toMatch(/address/);
    expect(venueReady({ place: { ...typed, area: ' ' } })).toBe(false);
    expect(venueProblem({ place: { ...typed, area: '' } })).toMatch(/area/);
    expect(venueProblem(null)).toMatch(/name, full address and area/);
  });

  it('a link or a pin adds the exact point', () => {
    const exact = { ...typed, lng: 77.2, lat: 28.5, source: 'link' };
    expect(venuePayload({ place: exact }).place).toMatchObject({
      lng: 77.2,
      lat: 28.5,
      source: 'link',
    });
    // A spot doesn't replace the address or the area.
    expect(venueReady({ place: { ...exact, address: '' } })).toBe(false);
    expect(venueReady({ place: { ...exact, area: '' } })).toBe(false);
  });

  it('for an admin a spot or a listed place is enough; the address is the fallback', () => {
    const admin = { admin: true };
    expect(venueReady({ place: { name: 'Pop-up' } }, admin)).toBe(false);
    expect(venueProblem({ place: { name: 'Pop-up' } }, admin)).toMatch(/spot.*address/);
    expect(venueReady({ place: { name: 'Pop-up', lng: 77.2, lat: 28.5 } }, admin)).toBe(true);
    expect(venueReady({ place: { name: 'Pop-up', address: '3 Some Lane' } }, admin)).toBe(true);
    expect(venueReady({ venueId: 'v1' }, admin)).toBe(true);
    // Submitters are unchanged.
    expect(venueReady({ place: { name: 'Pop-up', lng: 77.2, lat: 28.5 } })).toBe(false);
  });

  it('for an admin a spot or a listed place is enough; the address is the fallback', () => {
    const admin = { admin: true };
    expect(venueReady({ place: { name: 'Pop-up' } }, admin)).toBe(false);
    expect(venueProblem({ place: { name: 'Pop-up' } }, admin)).toMatch(/spot.*address/);
    expect(venueReady({ place: { name: 'Pop-up', lng: 77.2, lat: 28.5 } }, admin)).toBe(true);
    expect(venueReady({ place: { name: 'Pop-up', address: '3 Some Lane' } }, admin)).toBe(true);
    expect(venueReady({ venueId: 'v1' }, admin)).toBe(true);
    // Submitters are unchanged.
    expect(venueReady({ place: { name: 'Pop-up', lng: 77.2, lat: 28.5 } })).toBe(false);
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
