import { describe, expect, it } from 'vitest';
import { AVATAR_IDS, avatarSrc, avatarSrcSet } from './profile';

describe('avatar manifest', () => {
  it('has stable ids with both sizes, content-hashed', () => {
    expect(AVATAR_IDS.length).toBeGreaterThanOrEqual(12);
    for (const id of AVATAR_IDS) {
      expect(id).toMatch(/^av\d{2,}$/);
      expect(avatarSrc(id, 'sm')).toMatch(new RegExp(`^/avatars/${id}-96[.][0-9a-f]{8}[.]webp$`));
      expect(avatarSrc(id, 'lg')).toMatch(new RegExp(`^/avatars/${id}-256[.][0-9a-f]{8}[.]webp$`));
    }
  });

  it('keeps every id that existing users may hold (av01–av24)', () => {
    for (let i = 1; i <= 24; i += 1)
      expect(AVATAR_IDS).toContain(`av${String(i).padStart(2, '0')}`);
  });

  it('returns nothing for unknown ids', () => {
    expect(avatarSrc('nope')).toBeNull();
    expect(avatarSrcSet('nope')).toBeUndefined();
    expect(avatarSrcSet('av01')).toMatch(/ 96w, .* 256w$/);
  });
});
