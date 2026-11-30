import { describe, expect, it } from 'vitest';
import { windowCounts } from './counts';

// Thu 26 Nov 2026, 2 pm IST. Today ends at midnight; the weekend is Sat 28 – Sun 29.
const now = new Date('2026-11-26T14:00:00+05:30');
const at = (local, hours = 2, over = {}) => ({
  startsAt: new Date(`${local}+05:30`).toISOString(),
  endsAt: new Date(new Date(`${local}+05:30`).getTime() + hours * 3600e3).toISOString(),
  type: { _id: 'music' },
  price: { kind: 'free' },
  ...over,
});

const plans = [
  at('2026-11-26T12:00:00', 3), // on now
  at('2026-11-26T20:00:00'), // tonight
  at('2026-11-26T08:00:00', 2), // ended this morning
  at('2026-11-27T19:00:00', 2, { type: { _id: 'food' }, price: { kind: 'paid' } }), // tomorrow
  at('2026-11-28T10:00:00', 2, { type: { _id: 'food' } }), // Saturday
  at('2026-11-29T10:00:00', 2, { type: { _id: 'music' }, price: { kind: 'paid' } }), // Sunday
  at('2026-12-02T10:00:00'), // next week, inside "next 7 days"
];

describe('windowCounts', () => {
  it('counts each window, leaving out what has ended', () => {
    expect(windowCounts(plans, { now })).toEqual({
      upcoming: 6,
      today: 2,
      tomorrow: 1,
      weekend: 2,
      week: 6,
    });
  });

  it('follows the kind filter', () => {
    expect(windowCounts(plans, { now, types: ['food'] })).toEqual({
      upcoming: 2,
      today: 0,
      tomorrow: 1,
      weekend: 1,
      week: 2,
    });
  });

  it('follows the price filter, and both together', () => {
    expect(windowCounts(plans, { now, price: 'paid' })).toEqual({
      upcoming: 2,
      today: 0,
      tomorrow: 1,
      weekend: 1,
      week: 2,
    });
    expect(windowCounts(plans, { now, price: 'paid', types: ['music'] }).week).toBe(1);
  });

  it('is all zeros for nothing', () => {
    expect(windowCounts([], { now })).toEqual({
      upcoming: 0,
      today: 0,
      tomorrow: 0,
      weekend: 0,
      week: 0,
    });
    expect(windowCounts(undefined, { now }).week).toBe(0);
  });
});
