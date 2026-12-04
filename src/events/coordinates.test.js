import { describe, expect, it } from 'vitest';
import { mapsUrl, parseCoordinates } from './coordinates';

describe('parseCoordinates', () => {
  it('reads what Google Maps gives (latitude, longitude)', () => {
    expect(parseCoordinates('28.5245, 77.2066')).toEqual({
      lat: 28.5245,
      lng: 77.2066,
      swapped: false,
    });
    expect(parseCoordinates('28.5245,77.2066')).toMatchObject({ lat: 28.5245, lng: 77.2066 });
    expect(parseCoordinates('  28.5245 77.2066 ')).toMatchObject({ lat: 28.5245, lng: 77.2066 });
    expect(parseCoordinates('(28.5245, 77.2066)')).toMatchObject({ lat: 28.5245, lng: 77.2066 });
    expect(parseCoordinates('28.5245° N, 77.2066° E')).toMatchObject({
      lat: 28.5245,
      lng: 77.2066,
    });
  });

  it('rounds to 6 places', () => {
    expect(parseCoordinates('28.52451234567, 77.20661234567')).toMatchObject({
      lat: 28.524512,
      lng: 77.206612,
    });
  });

  it('flips a clear longitude, latitude pair and says so', () => {
    expect(parseCoordinates('77.2066, 28.5245')).toEqual({
      lat: 28.5245,
      lng: 77.2066,
      swapped: true,
    });
  });

  it('leaves other pairs as given for the server to judge', () => {
    expect(parseCoordinates('19.076, 72.8777')).toMatchObject({
      lat: 19.076,
      lng: 72.8777,
      swapped: false,
    });
  });

  it('rejects junk, a wrong number count and out-of-range values', () => {
    expect(parseCoordinates('').error).toMatch(/Paste/);
    expect(parseCoordinates('Saket, Delhi').error).toMatch(/doesn’t look like coordinates/);
    expect(parseCoordinates('28.5245').error).toMatch(/exactly two/);
    expect(parseCoordinates('28.5, 77.2, 10').error).toMatch(/exactly two/);
    expect(parseCoordinates('128.5, 277.2').error).toMatch(/out of range/);
    expect(parseCoordinates(null).error).toMatch(/Paste/);
  });
});

describe('mapsUrl', () => {
  it('opens the spot in Google Maps', () => {
    expect(mapsUrl({ lat: 28.5245, lng: 77.2066 })).toBe(
      'https://www.google.com/maps?q=28.5245,77.2066',
    );
  });
});
