import { describe, expect, it } from 'vitest';
import { canOpenProfiles, claimTarget } from './claim';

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
