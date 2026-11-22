import { describe, expect, it } from 'vitest';
import { getResolution, isValidCell } from 'h3-js';
import { pointInRing, snapToCell } from './personCell';

describe('snapToCell', () => {
  it('turns a point into a resolution-7 cell id and nothing else', async () => {
    const result = await snapToCell({ lng: 77.2066, lat: 28.5245 });
    expect(Object.keys(result).sort()).toEqual(['h3Cell', 'insideNcr']);
    expect(isValidCell(result.h3Cell)).toBe(true);
    expect(getResolution(result.h3Cell)).toBe(7);
    expect(result.insideNcr).toBe(true);
    // The output carries no coordinates.
    expect(JSON.stringify(result)).not.toMatch(/28\.52|77\.20/);
  });

  it('nearby points in the same ~1 km area share a cell', async () => {
    const a = await snapToCell({ lng: 77.2066, lat: 28.5245 });
    const b = await snapToCell({ lng: 77.2068, lat: 28.5246 });
    expect(a.h3Cell).toBe(b.h3Cell);
  });

  it('flags points outside Delhi NCR', async () => {
    expect((await snapToCell({ lng: 72.8777, lat: 19.076 })).insideNcr).toBe(false);
  });

  it('rejects invalid points', async () => {
    await expect(snapToCell({ lng: NaN, lat: 28 })).rejects.toThrow();
  });
});

describe('pointInRing', () => {
  it('handles a simple square', () => {
    const square = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ];
    expect(pointInRing(0.5, 0.5, square)).toBe(true);
    expect(pointInRing(2, 2, square)).toBe(false);
  });
});
