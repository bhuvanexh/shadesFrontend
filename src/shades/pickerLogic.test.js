import { describe, expect, it } from 'vitest';
import {
  LIVE_BELOW,
  anyCover,
  buildOptions,
  defaultIndex,
  dropdownMaxHeight,
  isMusicKind,
  matchStrength,
  minQueryLength,
  scrollNeeded,
  strongCount,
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

describe('matchStrength', () => {
  const song = (title, subtitle) => item(title, title, { subtitle });
  const drake = song('Not You Too', 'Drake feat. Chris Brown · 2020');
  const junk = song('A Little Too Not Over You', 'David Archuleta');

  it('puts the typed words in order inside the title on top', () => {
    expect(matchStrength(drake, 'not you too')).toBe(4);
    expect(matchStrength(drake, 'Not You')).toBe(3);
  });

  it('understands title plus artist, in either order', () => {
    expect(matchStrength(drake, 'not you too drake')).toBe(4);
    expect(matchStrength(drake, 'drake not you too')).toBe(2);
    expect(matchStrength(song('Marvins Room', 'Drake'), 'drake')).toBe(3);
    expect(matchStrength(song('Pink Moon', 'Nick Drake'), 'drake')).toBe(2);
  });

  it('keeps words scattered through the title below real answers', () => {
    expect(matchStrength(junk, 'not you too')).toBe(1);
    expect(matchStrength(song('Pink Moon', 'Nick Drake'), 'not you too')).toBe(0);
  });

  it('ignores accents and punctuation', () => {
    expect(matchStrength(song('Déjà Vu', 'Beyoncé'), 'deja vu beyonce')).toBe(4);
    expect(matchStrength(song('Karma Police', 'Radiohead'), 'karma-police')).toBe(4);
  });
});

describe('ordering and the row Enter takes', () => {
  const song = (id, title, subtitle) => item(id, title, { subtitle });

  it('shows the real answer above loose matches, even if it came from the live search', () => {
    const options = buildOptions({
      typed: 'not you too',
      suggestions: [song('1', 'A Little Too Not Over You', 'David Archuleta')],
      live: [song('2', 'Not You Too', 'Drake feat. Chris Brown')],
    });
    expect(options.map((o) => o.title)).toEqual([
      'Not You Too',
      'A Little Too Not Over You',
      'not you too',
    ]);
    expect(defaultIndex(options)).toBe(0);
  });

  it('never makes a loose match the default: with no real answer, Enter takes the typed text', () => {
    const options = buildOptions({
      typed: 'not you too',
      suggestions: [song('1', 'A Little Too Not Over You', 'David Archuleta')],
    });
    expect(options.at(defaultIndex(options)).addAsText).toBe(true);
  });

  it('keeps the server order among equally good answers', () => {
    const options = buildOptions({
      typed: 'kasoor',
      suggestions: [
        song('1', 'Kasoor', 'Prateek Kuhad'),
        song('2', 'Kasoor (Live)', 'Prateek Kuhad'),
      ],
    });
    expect(options.slice(0, 2).map((o) => o.providerId)).toEqual(['1', '2']);
    expect(defaultIndex(options)).toBe(0);
  });

  it('counts only real answers when deciding to ask the live search', () => {
    const loose = [song('1', 'A Little Too Not Over You', 'David Archuleta')];
    expect(strongCount(loose, 'not you too')).toBe(0);
    expect(strongCount([song('2', 'Not You Too', 'Drake')], 'not you too')).toBe(1);
  });

  it('with nothing typed (browsing popular) leaves the order alone and picks the first', () => {
    const options = buildOptions({
      typed: '',
      suggestions: [song('1', 'B', 'x'), song('2', 'A', 'y')],
    });
    expect(options.map((o) => o.title)).toEqual(['B', 'A']);
    expect(defaultIndex(options)).toBe(0);
  });
});
