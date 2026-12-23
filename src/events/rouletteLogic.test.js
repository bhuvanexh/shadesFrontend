import { describe, expect, it } from 'vitest';
import { dealWeekendTickets, matchesBudget, matchesCorridor, metroForEvent } from './rouletteLogic';

describe('Phase 52 Weekend Roulette & Delhi Metro badge logic', () => {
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

  it('filters by budget and deals up to 3 varied tickets deterministically per spin', () => {
    const pool = [
      {
        _id: '1',
        title: 'Lodhi Silent Read',
        area: 'Lodhi Garden',
        price: { kind: 'free' },
        type: { slug: 'books' },
      },
      {
        _id: '2',
        title: 'Jazz at Piano Man',
        area: 'Safdarjung',
        price: { kind: 'paid', amountInr: 499 },
        type: { slug: 'gig' },
      },
      {
        _id: '3',
        title: 'Stadium Concert',
        area: 'JLN',
        price: { kind: 'paid', amountInr: 2500 },
        type: { slug: 'gig' },
      },
      {
        _id: '4',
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

    const dealt = dealWeekendTickets(pool, { budget: 'under500', spin: 1, limit: 3 });
    expect(dealt.poolCount).toBe(3);
    expect(dealt.tickets).toHaveLength(3);
    expect(dealt.tickets.map((t) => t._id)).not.toContain('3');
  });
});
