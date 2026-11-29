import { describe, expect, it } from 'vitest';
import {
  LIVE_BELOW,
  anyCover,
  buildOptions,
  dropdownMaxHeight,
  isMusicKind,
  minQueryLength,
  scrollNeeded,
} from './pickerLogic';

const item = (providerId, title, extra = {}) => ({
  provider: 'musicbrainz',
  providerId,
  kind: 'song',
  title,
  ...extra,
});

describe('buildOptions', () => {
  it('keeps the server order, adds live results below, and ends with the typed text', () => {
    const options = buildOptions({
      typed: 'kasoor',
      suggestions: [item('1', 'Kasoor'), item('2', 'Kasoor (Live)')],
      live: [item('3', 'Kasoor Remix')],
    });
    expect(options.map((o) => o.title)).toEqual([
      'Kasoor',
      'Kasoor (Live)',
      'Kasoor Remix',
      'kasoor',
    ]);
    expect(options.map((o) => o.section)).toEqual(['suggestions', 'suggestions', 'live', 'text']);
    expect(options.at(-1).addAsText).toBe(true);
  });

  it('shows a live result only once, even if the index has it', () => {
    const options = buildOptions({
      typed: 'a',
      suggestions: [item('1', 'A')],
      live: [item('1', 'A'), item('2', 'B')],
    });
    expect(options.map((o) => o.providerId ?? 'text')).toEqual(['1', '2', 'text']);
  });

  it('with nothing typed it is just the popular list, no typed row', () => {
    const options = buildOptions({ typed: '', suggestions: [item('1', 'A')] });
    expect(options).toHaveLength(1);
    expect(options.some((o) => o.addAsText)).toBe(false);
  });

  it('offers the typed text alone when nothing was found, so Enter still works', () => {
    const options = buildOptions({ typed: 'my own band' });
    expect(options).toHaveLength(1);
    expect(options[0]).toMatchObject({ addAsText: true, title: 'my own band' });
  });
});

describe('small helpers', () => {
  it('knows music kinds and the live threshold', () => {
    expect(['artist', 'album', 'song'].every(isMusicKind)).toBe(true);
    expect(isMusicKind('film')).toBe(false);
    expect(LIVE_BELOW).toBe(3);
    expect(minQueryLength('song')).toBe(1);
    expect(minQueryLength('film')).toBe(2);
  });

  it('adds a cover gutter only when some suggestion has a cover', () => {
    expect(anyCover([item('1', 'A'), { addAsText: true, title: 'x' }])).toBe(false);
    expect(anyCover([item('1', 'A', { thumbUrl: 'https://x/y.jpg' })])).toBe(true);
    expect(anyCover([{ addAsText: true, thumbUrl: 'ignored' }])).toBe(false);
  });
});

describe('scrollNeeded', () => {
  const base = { visibleTop: 100, visibleBottom: 800, dropdownHeight: 340 };

  it('does nothing when the input and its dropdown already fit', () => {
    expect(scrollNeeded({ ...base, inputTop: 200, inputBottom: 248 })).toBe(0);
  });

  it('scrolls by exactly the shortfall, plus the margin', () => {
    // input bottom 600 + gap 4 + dropdown 340 + margin 16 = 960; 160 px below the visible 800.
    expect(scrollNeeded({ ...base, inputTop: 552, inputBottom: 600 })).toBe(160);
  });

  it('never pushes the input above the top of the panel', () => {
    // Needs 400 px but the input is only 120 px below the panel top (minus the 16 px margin).
    expect(scrollNeeded({ ...base, inputTop: 220, inputBottom: 268, visibleBottom: 400 })).toBe(
      104,
    );
  });

  it('copes with a visible area too small for anything', () => {
    expect(scrollNeeded({ ...base, inputTop: 100, inputBottom: 148, visibleBottom: 120 })).toBe(0);
  });
});

describe('dropdownMaxHeight', () => {
  it('ends the dropdown inside the visible area, within sane bounds', () => {
    expect(dropdownMaxHeight({ inputBottom: 300, visibleBottom: 800 })).toBe(340);
    expect(dropdownMaxHeight({ inputBottom: 500, visibleBottom: 800 })).toBe(280);
    expect(dropdownMaxHeight({ inputBottom: 700, visibleBottom: 800 })).toBe(180);
  });
});
