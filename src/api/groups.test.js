import { describe, expect, it } from 'vitest';
import { groupLogoUrl } from './groups';

describe('groupLogoUrl (Phase 39)', () => {
  it('is null without a logo, and a cache-busting path with one', () => {
    expect(groupLogoUrl(null)).toBeNull();
    expect(groupLogoUrl({ slug: 'sur-collective', logoHash: '' })).toBeNull();
    const url = groupLogoUrl({ slug: 'sur-collective', logoHash: 'abc123' });
    expect(url).toMatch(/\/groups\/sur-collective\/logo\?v=abc123$/);
  });
});
