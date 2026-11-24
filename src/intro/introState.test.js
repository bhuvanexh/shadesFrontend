import { describe, expect, it } from 'vitest';
import { chipForPicks, shouldShowIntro } from './introState';

describe('shouldShowIntro', () => {
  const at = (pathname, search = '') => ({ pathname, search });
  it('shows on the first plain visit to the globe', () => {
    expect(shouldShowIntro(at('/'), false)).toBe(true);
    expect(shouldShowIntro(at('/', '?mode=events&shade=film'), false)).toBe(true);
  });
  it('waits when the first visit is a shared link', () => {
    expect(shouldShowIntro(at('/u/riya'), false)).toBe(false);
    expect(shouldShowIntro(at('/i/abcd1234'), false)).toBe(false);
    expect(shouldShowIntro(at('/', '?mode=events&event=abc'), false)).toBe(false);
    expect(shouldShowIntro(at('/', '?person=abc'), false)).toBe(false);
  });
  it('does not show again once seen', () => {
    expect(shouldShowIntro(at('/'), true)).toBe(false);
  });
  it('replays on ?intro=1', () => {
    expect(shouldShowIntro(at('/', '?intro=1'), true)).toBe(true);
  });
});

describe('chipForPicks', () => {
  it('one pick selects that chip', () => {
    expect(chipForPicks(['film'])).toBe('film');
    expect(chipForPicks(['film', 'film'])).toBe('film');
  });
  it('none, several or only "other" → All', () => {
    expect(chipForPicks([])).toBe('all');
    expect(chipForPicks(['music', 'books'])).toBe('all');
    expect(chipForPicks(['other'])).toBe('all');
    expect(chipForPicks(['other', 'books'])).toBe('books');
  });
});
