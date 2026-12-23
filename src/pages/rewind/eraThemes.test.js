import { describe, expect, it } from 'vitest';
import { adjacentPlayableYear, defaultPlayableYear, eraProfileFor } from './eraThemes';

describe('Phase 53 Sensory Rewind era tapes & playable navigation', () => {
  const ready = [
    { year: 1998, count: 11 },
    { year: 2008, count: 11 },
    { year: 2016, count: 10 },
    { year: 2020, count: 11 },
  ];

  it('defaults first-time visitors to a warm golden year (2008) instead of 2020 lockdown', () => {
    expect(defaultPlayableYear(ready)).toBe(2008);
    expect(defaultPlayableYear([{ year: 2020, count: 11 }])).toBe(2020);
  });

  it('steps strictly across approved playable years without landing on unapproved dead years', () => {
    expect(adjacentPlayableYear(ready, 1998, 1)).toBe(2008);
    expect(adjacentPlayableYear(ready, 2008, -1)).toBe(1998);
    expect(adjacentPlayableYear(ready, 2008, 1)).toBe(2016);
    expect(adjacentPlayableYear(ready, 2020, 1)).toBeNull();
    expect(adjacentPlayableYear(ready, 1998, -1)).toBeNull();
  });

  it('provides anthem, duel and street-check guess configs for all 4 flagship tapes', () => {
    for (const y of [1998, 2008, 2016, 2020]) {
      const p = eraProfileFor(y);
      expect(p.anthem?.title).toBeTruthy();
      expect(p.duel?.a?.title).toBeTruthy();
      expect(p.guess?.options?.some((o) => o.correct)).toBe(true);
    }
  });
});
