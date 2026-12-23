import { describe, expect, it } from 'vitest';
import { BED, OBSTACLES, catAt, napLength, planTrip, turnTowards } from './cat';
import { HALF } from './contents';

const every = (trip, fn) => {
  for (let t = 0; t <= trip.length; t += 0.05) fn(catAt(trip, t), t);
};

describe('the cat', () => {
  it.each([0, 1, 2])('trip %i starts and ends asleep on the bed', (n) => {
    const trip = planTrip(n);
    for (const t of [0, trip.length]) {
      const c = catAt(trip, t);
      expect([c.x, c.y, c.z]).toEqual([BED.x, BED.y, BED.z]);
      expect(c.up).toBeCloseTo(0);
    }
    expect(trip.length).toBeGreaterThan(8);
    expect(trip.length).toBeLessThan(45);
  });
  it.each([0, 1, 2])('trip %i never jumps about or leaves the floor', (n) => {
    const trip = planTrip(n);
    let last = null;
    every(trip, (c) => {
      expect(Math.abs(c.x)).toBeLessThan(HALF - 0.05);
      expect(Math.abs(c.z)).toBeLessThan(HALF - 0.05);
      if (last) expect(Math.hypot(c.x - last.x, c.y - last.y, c.z - last.z)).toBeLessThan(0.12);
      last = c;
    });
  });
  it.each([0, 1, 2])('trip %i walks round the furniture, never through it', (n) => {
    const trip = planTrip(n);
    every(trip, (c) => {
      if (c.y > 0.01 || c.air) return;
      for (const [x, z, r] of OBSTACLES)
        expect(
          Math.hypot(c.x - x, c.z - z),
          `at ${c.x.toFixed(2)}, ${c.z.toFixed(2)}`,
        ).toBeGreaterThan(r);
    });
  });
  it('naps far longer than nothing, and turns the short way', () => {
    expect(napLength(0)).toBe(5);
    expect(napLength(3, () => 0)).toBe(14);
    expect(turnTowards(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(turnTowards(0, 0.05, 1)).toBeCloseTo(0.05);
  });
});
