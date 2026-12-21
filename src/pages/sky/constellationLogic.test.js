import { describe, expect, it } from 'vitest';
import { starLinks, starPoint } from './constellationLogic';

describe('constellation geometry', () => {
  it('keeps a star stable with room for labels and tap targets', () => {
    expect(starPoint('one')).toEqual(starPoint('one'));
    for (let i = 0; i < 100; i++) {
      const p = starPoint(String(i));
      expect(p.x).toBeGreaterThanOrEqual(10);
      expect(p.x).toBeLessThan(90);
      expect(p.y).toBeGreaterThanOrEqual(10);
      expect(p.y).toBeLessThan(86);
      expect(p.size).toBeGreaterThanOrEqual(5);
      expect(p.size).toBeLessThanOrEqual(9);
    }
  });
  it('connects to nearby earlier stars without cycles or self-links', () => {
    expect(starLinks([])).toEqual([]);
    expect(starLinks([{ x: 1, y: 2 }])).toEqual([]);
    expect(
      starLinks([
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 11, y: 0 },
        { x: 1, y: 0 },
      ]),
    ).toEqual([
      [0, 1],
      [1, 2],
      [0, 3],
    ]);
  });
});
