import { describe, expect, it } from 'vitest';
import { buildOptions, localIsCertain } from './pickerLogic';

const song = (provider, id, title, subtitle, extra = {}) => ({
  kind: 'song',
  provider,
  providerId: id,
  title,
  subtitle,
  ...extra,
});

describe('three sources: our index, Apple, MusicBrainz', () => {
  it("puts Apple's India order ahead of our index's, and MusicBrainz last", () => {
    const options = buildOptions({
      typed: 'drake',
      suggestions: [song('musicbrainz', 'm1', 'Best I Ever Had', 'Drake · 2009')],
      external: [
        song('itunes', 'a1', 'Hotline Bling', 'Drake · 2015'),
        song('itunes', 'a2', "God's Plan", 'Drake · 2018'),
      ],
      live: [song('musicbrainz', 'm9', 'Over', 'Drake · 2010')],
    });
    expect(options.map((o) => o.title)).toEqual([
      'Hotline Bling',
      "God's Plan",
      'Best I Ever Had',
      'Over',
      'drake',
    ]);
  });

  it('shows one row when two sources have the same song, keeping the indexed item', () => {
    const options = buildOptions({
      typed: 'gods plan',
      suggestions: [
        song('musicbrainz', 'm1', 'God’s Plan', 'Drake · 2018', { id: 'x', userCount: 2 }),
      ],
      external: [song('itunes', 'a2', "God's Plan", 'Drake · 2018')],
    });
    expect(options.filter((o) => !o.addAsText)).toHaveLength(1);
    expect(options[0]).toMatchObject({ provider: 'musicbrainz', id: 'x' });
  });

  it("ranks what Delhi picked, then India's chart, above Apple's order", () => {
    const options = buildOptions({
      typed: 'tum',
      suggestions: [
        song('musicbrainz', 'c', 'Tum Se', 'Raghav · 2024', { charted: true }),
        song('musicbrainz', 'p', 'Tum Hi Ho', 'Arijit Singh · 2013', { userCount: 7 }),
      ],
      external: [song('itunes', 'a', 'Tum Mile', 'Javed Ali · 2009')],
    });
    expect(options.slice(0, 3).map((o) => o.title)).toEqual(['Tum Hi Ho', 'Tum Se', 'Tum Mile']);
  });

  it('still puts a real answer above a loose match from a better source', () => {
    const options = buildOptions({
      typed: 'not you too',
      external: [song('itunes', 'x', 'A Little Too Not Over You', 'David Archuleta')],
      live: [song('musicbrainz', 'd', 'Not You Too', 'Drake feat. Chris Brown · 2020')],
    });
    expect(options[0].title).toBe('Not You Too');
  });
});

describe('localIsCertain (skip Apple)', () => {
  const hit = (title, subtitle, extra) => ({ title, subtitle, ...extra });

  it('only for an exact title (or title + artist) Delhi picked or that is on the chart', () => {
    expect(
      localIsCertain([hit('Kasoor', 'Prateek Kuhad · 2020', { userCount: 3 })], 'kasoor'),
    ).toBe(true);
    expect(
      localIsCertain(
        [hit('Kasoor', 'Prateek Kuhad · 2020', { userCount: 3 })],
        'kasoor prateek kuhad',
      ),
    ).toBe(true);
    expect(localIsCertain([hit('Ashke', 'Karan Aujla', { charted: true })], 'ashke')).toBe(true);
  });

  it('asks Apple otherwise', () => {
    expect(localIsCertain([hit('Kasoor', 'Prateek Kuhad', { userCount: 0 })], 'kasoor')).toBe(
      false,
    );
    expect(localIsCertain([hit('Kasoor', 'Prateek Kuhad', { userCount: 3 })], 'kaso')).toBe(false);
    expect(localIsCertain([], 'kasoor')).toBe(false);
  });
});
