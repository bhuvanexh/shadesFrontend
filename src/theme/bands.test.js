import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME_MODE, THEME_MODES, ist } from './bands';

describe('theme modes', () => {
  it('is just day and night, no time-of-day auto-follow', () => {
    expect(THEME_MODES).toEqual(['day', 'night']);
  });

  it('defaults to night', () => {
    expect(DEFAULT_THEME_MODE).toBe('night');
    expect(THEME_MODES).toContain(DEFAULT_THEME_MODE);
  });
});

describe('ist (clock only; no longer drives the theme)', () => {
  it('reads the hour in Delhi time, whatever the host timezone', () => {
    // 2026-01-01T00:00Z is 05:30 in IST.
    expect(ist(new Date('2026-01-01T00:00:00Z')).hour).toBe(5);
  });

  it('formats a 12-hour clock with am/pm', () => {
    const clock = ist(new Date('2026-01-01T00:00:00Z'));
    expect(clock.hm).toBe('5:30');
    expect(clock.ap).toBe('am');
  });
});

describe('moodFor (Phase 38: the clock follows the time of day)', async () => {
  const { moodFor } = await import('./voice');
  it('names the time of day in Delhi', () => {
    expect(moodFor(7)).toBe('morning');
    expect(moodFor(14)).toBe('afternoon');
    expect(moodFor(19)).toBe('evening');
    expect(moodFor(23)).toBe('after dark');
    expect(moodFor(2)).toBe('after dark');
  });
});
