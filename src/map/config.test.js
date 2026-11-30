import { describe, expect, it } from 'vitest';
import { DELHI, REGION, WORLD, zoomLevelOf } from './config';

describe("zoomLevelOf (the globe button's three stops)", () => {
  it('names where the camera is', () => {
    expect(zoomLevelOf(DELHI.zoom)).toBe('ncr');
    expect(zoomLevelOf(7)).toBe('ncr');
    expect(zoomLevelOf(6.9)).toBe('region');
    expect(zoomLevelOf(REGION.zoom)).toBe('region');
    expect(zoomLevelOf(3)).toBe('region');
    expect(zoomLevelOf(2.9)).toBe('world');
    expect(zoomLevelOf(WORLD.zoom)).toBe('world');
  });
});
