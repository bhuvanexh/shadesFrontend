import { describe, expect, it } from 'vitest';
import { bandFor, ist, resolveTheme } from './bands';

describe('time-of-day bands', () => {
  it('maps band edges to the right theme', () => {
    expect(bandFor(4)).toBe('night');
    expect(bandFor(5)).toBe('dawn');
    expect(bandFor(8)).toBe('day');
    expect(bandFor(17)).toBe('dusk');
    expect(bandFor(20)).toBe('night');
  });

  it('reads the hour in Delhi time, whatever the host timezone', () => {
    // 2026-01-01T00:00Z is 05:30 in IST.
    expect(ist(new Date('2026-01-01T00:00:00Z')).hour).toBe(5);
    expect(resolveTheme('auto', new Date('2026-01-01T00:00:00Z'))).toBe('dawn');
  });

  it('honours a pinned mode', () => {
    expect(resolveTheme('night', new Date('2026-01-01T06:00:00Z'))).toBe('night');
  });
});
