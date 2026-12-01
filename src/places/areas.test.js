import { describe, expect, it } from 'vitest';
import { decodeAreas, nearestArea, normaliseText, searchAreas } from './areas';

const areas = decodeAreas([
  ['delhi--saket', 'Saket', null, 'delhi', 77.2066, 28.5245],
  ['delhi--press-enclave-saket', 'Press Enclave, Saket', 'delhi--saket', 'delhi', 77.21, 28.528],
  ['delhi--sector-14-dwarka', 'Sector 14, Dwarka', 'delhi--dwarka', 'delhi', 77.02, 28.6],
  ['delhi--dwarka', 'Dwarka', null, 'delhi', 77.04, 28.59],
  ['noida--sector-18', 'Sector 18, Noida', null, 'noida', 77.3243, 28.5707],
  ['gurugram--sector-18', 'Sector 18, Gurugram', null, 'gurugram', 77.07, 28.49],
  ['delhi--hauz-khas', 'Hauz Khas', null, 'delhi', 77.2001, 28.5494],
]);

describe('areas on the device (Phase 14)', () => {
  it('normalises text', () => {
    expect(normaliseText('  Sector-62, NOIDA ')).toBe('sector 62 noida');
  });

  it('searches every word in the label or the city, best match first', () => {
    expect(searchAreas(areas, 'saket').map((a) => a.key)).toEqual([
      'delhi--saket',
      'delhi--press-enclave-saket',
    ]);
    expect(searchAreas(areas, 'sector 18 noida').map((a) => a.key)).toEqual(['noida--sector-18']);
    expect(searchAreas(areas, 'sector 18').map((a) => a.key)).toHaveLength(2);
    expect(searchAreas(areas, 'hauz').map((a) => a.key)).toEqual(['delhi--hauz-khas']);
    expect(searchAreas(areas, 'x')).toEqual([]);
  });

  it('finds the nearest area, optionally top-level only', () => {
    const p = { lat: 28.5279, lng: 77.2099 };
    expect(nearestArea(areas, p).key).toBe('delhi--press-enclave-saket');
    expect(nearestArea(areas, p, { topLevel: true }).key).toBe('delhi--saket');
    expect(nearestArea(areas, { lat: 19.07, lng: 72.87 })).toBe(null);
  });
});
