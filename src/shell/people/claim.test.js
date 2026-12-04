import { describe, expect, it } from 'vitest';
import { canOpenProfiles, claimTarget, dotChecklist } from './claim';

describe('claimTarget', () => {
  it('sends visitors to sign in', () => {
    expect(claimTarget(null).to).toBe('/login');
  });
  it('sends people without a shade to onboarding, then people without an area to settings', () => {
    expect(claimTarget({ unlockedShades: [] }).to).toBe('/onboarding');
    expect(claimTarget({ unlockedShades: ['music'] }).to).toBe('/me/settings');
  });
  it('is null once the dot is lit', () => {
    expect(claimTarget({ unlockedShades: ['film'], location: { h3Cell: '87' } })).toBeNull();
  });
});

describe('canOpenProfiles', () => {
  it('needs an account with a filled shade', () => {
    expect(canOpenProfiles(null)).toBe(false);
    expect(canOpenProfiles({ unlockedShades: [] })).toBe(false);
    expect(canOpenProfiles({ unlockedShades: ['books'] })).toBe(true);
  });
});

describe('dotChecklist (Phase 36)', () => {
  it('is null for visitors', () => {
    expect(dotChecklist(null)).toBeNull();
  });
  it('asks for a shade first, then the area, then a fist bump', () => {
    const fresh = dotChecklist({ role: 'user', unlockedShades: [] });
    expect(fresh.steps.map((s) => s.done)).toEqual([false, false, false]);
    expect(fresh.next.to).toBe('/onboarding');
    const shaded = dotChecklist({ role: 'user', unlockedShades: ['music'] });
    expect(shaded.next.to).toBe('/me/settings');
    const lit = dotChecklist({
      role: 'user',
      unlockedShades: ['music'],
      location: { h3Cell: '87' },
    });
    expect(lit.next).toMatchObject({ search: '?list=view' });
  });
  it('asks guests to save with Google instead of a fist bump', () => {
    const guest = dotChecklist({
      role: 'guest',
      unlockedShades: ['film'],
      location: { h3Cell: '87' },
    });
    expect(guest.steps.map((s) => s.id)).toEqual(['shade', 'area', 'google']);
    expect(guest.next.to).toBe('/me');
  });
  it('is null once a Google user has a dot and has bumped someone', () => {
    const user = { role: 'user', unlockedShades: ['books'], location: { h3Cell: '87' } };
    expect(dotChecklist(user, { bumped: true })).toBeNull();
  });
});
