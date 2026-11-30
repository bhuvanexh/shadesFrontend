import { describe, expect, it } from 'vitest';
import {
  addDays,
  dayKey,
  istDateTime,
  recurrenceLabel,
  timesFrom,
  toIstParts,
  windowFor,
} from './time';

const ist = (local) => new Date(`${local}+05:30`);

describe('IST windows (spec §7.4)', () => {
  it('today/tomorrow flip at IST midnight', () => {
    expect(windowFor('today', ist('2026-11-24T23:59:00')).days).toEqual(['2026-11-24']);
    expect(windowFor('today', ist('2026-11-25T00:00:00')).days).toEqual(['2026-11-25']);
    expect(windowFor('tomorrow', ist('2026-11-24T23:59:00')).days).toEqual(['2026-11-25']);
    expect(dayKey(new Date('2026-11-24T18:30:00Z'))).toBe('2026-11-25');
  });
  it('all upcoming: today and 89 days on, with a two-week day picker', () => {
    const w = windowFor('upcoming', ist('2026-11-24T10:00:00'));
    expect(w.days).toHaveLength(14);
    expect(w.days[0]).toBe('2026-11-24');
    expect(w.from.toISOString()).toBe('2026-11-23T18:30:00.000Z');
    expect(w.to.toISOString()).toBe('2027-02-21T18:30:00.000Z');
  });
  it('this weekend: coming Sat–Sun; Saturday → Sat+Sun; Sunday → today', () => {
    expect(windowFor('weekend', ist('2026-11-24T12:00:00')).days).toEqual([
      '2026-11-28',
      '2026-11-29',
    ]);
    expect(windowFor('weekend', ist('2026-11-28T09:00:00')).days).toEqual([
      '2026-11-28',
      '2026-11-29',
    ]);
    expect(windowFor('weekend', ist('2026-11-29T09:00:00')).days).toEqual(['2026-11-29']);
    const w = windowFor('weekend', ist('2026-11-24T12:00:00'));
    expect(w.from.toISOString()).toBe('2026-11-27T18:30:00.000Z');
    expect(w.to.toISOString()).toBe('2026-11-29T18:30:00.000Z');
  });
  it('addDays crosses months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('recurrence labels', () => {
  it('names the days', () => {
    expect(recurrenceLabel({ weekdays: [6, 2] })).toBe('Every Tue · Sat');
    expect(recurrenceLabel({ weekdays: [1, 2, 3, 4, 5] })).toBe('Weekdays');
    expect(recurrenceLabel({ weekdays: [0, 6] })).toBe('Weekends');
    expect(recurrenceLabel({ weekdays: [0, 1, 2, 3, 4, 5, 6] })).toBe('Every day');
    expect(recurrenceLabel({ weekdays: [4], until: '2026-12-19' })).toBe('Every Thu, until 19 Dec');
    expect(recurrenceLabel(null)).toBe('');
  });
});

describe('IST form values', () => {
  it('round-trips date and time inputs in IST whatever the device zone', () => {
    const d = istDateTime('2026-11-28', '21:30');
    expect(d.toISOString()).toBe('2026-11-28T16:00:00.000Z');
    expect(toIstParts(d)).toEqual({ date: '2026-11-28', time: '21:30' });
    expect(toIstParts(ist('2026-11-29T00:15:00'))).toEqual({ date: '2026-11-29', time: '00:15' });
  });
});

describe('timesFrom', () => {
  it('an end before the start is after midnight', () => {
    const late = timesFrom('2026-11-28', '23:30', '02:00');
    expect(late.startsAt.toISOString()).toBe('2026-11-28T18:00:00.000Z');
    expect(late.endsAt.toISOString()).toBe('2026-11-28T20:30:00.000Z');
    const same = timesFrom('2026-11-28', '19:00', '22:00');
    expect(same.endsAt - same.startsAt).toBe(3 * 3600000);
  });
});
