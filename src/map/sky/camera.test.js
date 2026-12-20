import { describe, expect, it } from 'vitest';
import { SKY_CENTER, SWAY, globeZoom, skyFraming, swayLng } from './camera';

describe('sky camera', () => {
  it('a bigger globe needs a higher zoom', () => {
    expect(globeZoom(300)).toBeGreaterThan(globeZoom(150));
    expect(globeZoom(512 / (2 * Math.PI), 0)).toBeCloseTo(0);
  });
  it('frames the whole globe on a phone, lower than centre', () => {
    const f = skyFraming(390, 844);
    expect(f.zoom).toBeGreaterThan(0.4);
    expect(f.zoom).toBeLessThan(1.4);
    expect(f.padding.top).toBeGreaterThan(100);
  });
  it('desktop gets a larger globe', () => {
    expect(skyFraming(1440, 900).zoom).toBeGreaterThan(skyFraming(390, 844).zoom);
  });
  it('sways over India and never further than the limit', () => {
    expect(swayLng(0)).toBe(SKY_CENTER.lng);
    for (let t = 0; t < SWAY.periodMs; t += 7919) {
      expect(Math.abs(swayLng(t) - SKY_CENTER.lng)).toBeLessThanOrEqual(SWAY.degrees + 1e-9);
    }
    expect(swayLng(SWAY.periodMs / 4)).toBeCloseTo(SKY_CENTER.lng + SWAY.degrees);
  });
});
