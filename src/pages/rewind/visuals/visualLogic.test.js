import { describe, expect, it } from 'vitest';
import {
  calendarParts,
  eraOf,
  initialsGrid,
  stationLayout,
  tickerText,
  usesPhoto,
} from './visualLogic';

describe('rewind scene helpers', () => {
  it('spreads stations along the line', () => {
    expect(stationLayout(['A', 'B'])).toEqual([
      { name: 'A', x: 20 },
      { name: 'B', x: 300 },
    ]);
    expect(stationLayout(['A', 'B', 'C']).map((s) => s.x)).toEqual([20, 160, 300]);
  });
  it('formats ticker values in Indian grouping', () => {
    expect(tickerText(100000, 100000)).toBe('1,00,000');
    expect(tickerText(49999.6, 100000)).toBe('50,000');
    expect(tickerText(87.16, 87.2)).toBe('87.2');
  });
  it('knows the music era', () => {
    expect(eraOf(1998)).toBe('cassette');
    expect(eraOf(2008)).toBe('cd');
    expect(eraOf(2020)).toBe('phone');
  });
  it('reads calendar dates', () => {
    expect(calendarParts('1998-12-03')).toEqual({ year: 1998, month: 'DEC', day: 3 });
    expect(calendarParts('2020-03')).toEqual({ year: 2020, month: 'MAR', day: 1 });
  });
  it('a call has nine tiles with you in the middle', () => {
    const g = initialsGrid('JioMeet');
    expect(g).toHaveLength(9);
    expect(g[4]).toBe('You');
    expect(g.filter((t) => t === 'You')).toHaveLength(1);
  });
  it('photos are pinned only to scenes without their own picture', () => {
    expect(usesPhoto('ticker')).toBe(true);
    expect(usesPhoto('poster')).toBe(false);
    expect(usesPhoto('remember')).toBe(false);
  });
});
