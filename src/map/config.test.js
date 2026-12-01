import { describe, expect, it } from 'vitest';
import { DELHI, WORLD, zoomLevelOf } from './config';

describe("zoomLevelOf (the globe button's three states)", () => {
  it('names where the camera is', () => {
    expect(zoomLevelOf(16)).toBe('close');
    expect(zoomLevelOf(11.5)).toBe('close');
    expect(zoomLevelOf(DELHI.zoom)).toBe('ncr');
    expect(zoomLevelOf(10)).toBe('ncr'); // People mode's NCR view
    expect(zoomLevelOf(6)).toBe('ncr');
    expect(zoomLevelOf(5.9)).toBe('world');
    expect(zoomLevelOf(WORLD.zoom)).toBe('world');
  });
});
