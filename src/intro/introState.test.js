import { describe, expect, it } from 'vitest';
import introConfig from './introConfig';
import { shouldShowIntro, splitHighlight, startModeFor } from './introState';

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

describe('startModeFor', () => {
  it('People only when chosen; Skip or anything else starts on Events', () => {
    expect(startModeFor('people')).toBe('people');
    expect(startModeFor('events')).toBe('events');
    expect(startModeFor(undefined)).toBe('events');
  });
});

describe('splitHighlight', () => {
  it('marks the platform word, whatever its case', () => {
    expect(splitHighlight('Pick your shade', 'shade')).toEqual([
      { text: 'Pick your ', hot: false },
      { text: 'shade', hot: true },
    ]);
    expect(splitHighlight('Shade first', 'shade').map((p) => p.hot)).toEqual([true, false]);
  });
  it('leaves the title alone with no word, no match, or a regex-looking word', () => {
    expect(splitHighlight('Pick', '')).toEqual([{ text: 'Pick', hot: false }]);
    expect(splitHighlight('Pick', 'shade')).toEqual([{ text: 'Pick', hot: false }]);
    expect(splitHighlight('a (b) c', '(b)').map((p) => p.hot)).toEqual([false, true, false]);
  });
});

describe('introConfig', () => {
  it('puts the room first, and offers Rewind only once it has content', () => {
    const { main, cards, links } = introConfig.choose;
    expect([main, ...cards, ...links].map((o) => o.id)).toEqual([
      'build',
      'chaar',
      'events',
      'people',
      'rewind',
      'sky',
    ]);
    expect(links.find((o) => o.id === 'rewind').requires).toBe('rewind');
    for (const id of ['build', 'chaar', 'sky']) expect(startModeFor(id)).toBe('events');
    expect(introConfig.choose.title.toLowerCase()).toContain(introConfig.choose.highlight);
    expect(introConfig.peopleBanner.title).toBeTruthy();
  });
});
