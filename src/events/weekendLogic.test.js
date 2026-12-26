import { describe, expect, it } from 'vitest';
import { dealPlans, matchesBudget, matchesCorridor, metroForEvent } from './weekendLogic';

describe('fix my weekend', () => {
  it('classifies Delhi NCR venues onto authentic Delhi Metro lines', () => {
    expect(metroForEvent({ area: 'Hauz Khas Village' }).id).toBe('yellow');
    expect(metroForEvent({ venueName: 'India Habitat Centre', area: 'Lodhi Road' }).id).toBe(
      'violet',
    );
    expect(metroForEvent({ area: 'Connaught Place' }).id).toBe('blue');
  });

  it('never guesses a line, and “South” is really South Delhi', () => {
    expect(metroForEvent({ area: 'Somewhere New' })).toBeNull();
    // "Auditorium" contains "ito" but isn't at ITO.
    expect(metroForEvent({ venueName: 'City Auditorium', area: 'Alipur' })).toBeNull();
    expect(matchesCorridor({ area: 'North Campus' }, 'south')).toBe(false);
    expect(matchesCorridor({ area: 'North Campus' }, 'yellow')).toBe(true);
    expect(matchesCorridor({ area: 'Shahpur Jat' }, 'south')).toBe(true);
    expect(matchesCorridor({ area: 'Somewhere New' }, 'yellow')).toBe(false);
  });

  it('filters by price and picks up to three, soonest first, different kinds before two of a kind', () => {
    const pool = [
      {
        id: '1',
        startsAt: '2026-12-27T10:00Z',
        title: 'Lodhi Silent Read',
        area: 'Lodhi Garden',
        price: { kind: 'free' },
        type: { slug: 'books' },
      },
      {
        id: '2',
        startsAt: '2026-12-26T15:00Z',
        title: 'Jazz at Piano Man',
        area: 'Safdarjung',
        price: { kind: 'paid', amountInr: 499 },
        type: { slug: 'gig' },
      },
      {
        id: '3',
        startsAt: '2026-12-26T12:00Z',
        title: 'Stadium Concert',
        area: 'JLN',
        price: { kind: 'paid', amountInr: 2500 },
        type: { slug: 'gig' },
      },
      {
        id: '4',
        startsAt: '2026-12-28T13:00Z',
        title: '35mm Screening',
        area: 'Hauz Khas',
        price: { kind: 'free' },
        type: { slug: 'film' },
      },
    ];
    expect(matchesBudget(pool[0], 'free')).toBe(true);
    expect(matchesBudget(pool[1], 'free')).toBe(false);
    expect(matchesBudget(pool[1], 'under500')).toBe(true);
    expect(matchesBudget(pool[2], 'under500')).toBe(false);

    const cheap = dealPlans(pool, { budget: 'under500' });
    expect(cheap.plans.map((p) => p.id)).toEqual(['2', '1', '4']);
    expect(cheap.more).toBe(false);

    const two = dealPlans(pool, {}, 3);
    expect(new Set(two.plans.map((p) => p.type.slug)).size).toBe(3);
    expect(two.more).toBe(true);
    const seen = two.plans.map((p) => p.id);
    const rest = dealPlans(pool, { seen });
    expect(rest.plans).toHaveLength(1);
    expect(seen).not.toContain(rest.plans[0].id);
    expect(rest.more).toBe(false);
  });
});
