import { describe, expect, it } from 'vitest';
import { chatDayLabel, startsNewDay } from './chatDays';

const NOW = new Date('2026-12-02T10:00:00+05:30');
const at = (s) => ({ createdAt: new Date(`${s}+05:30`).toISOString() });

describe('chat day dividers', () => {
  it('labels today, yesterday and older days in IST', () => {
    expect(chatDayLabel(at('2026-12-02T00:05:00').createdAt, NOW)).toBe('Today');
    expect(chatDayLabel(at('2026-12-01T23:59:00').createdAt, NOW)).toBe('Yesterday');
    expect(chatDayLabel(at('2026-11-30T12:00:00').createdAt, NOW)).toBe('Mon, 30 Nov');
    expect(chatDayLabel(at('2025-12-30T12:00:00').createdAt, NOW)).toMatch(/^Tue, 30 Dec,? 2025$/);
  });
  it('starts a new day at the first message and whenever the IST date changes', () => {
    const items = [
      at('2026-12-01T23:50:00'),
      at('2026-12-01T23:59:00'),
      at('2026-12-02T00:01:00'), // after IST midnight
      at('2026-12-02T09:00:00'),
    ];
    expect(items.map((_, i) => startsNewDay(items, i))).toEqual([true, false, true, false]);
  });
});
