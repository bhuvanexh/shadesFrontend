import { describe, expect, it } from 'vitest';
import {
  MAX_NAMES,
  defaultChoice,
  outcomeText,
  parseNames,
  pendingCount,
  resultKey,
  summarize,
} from './addByNameLogic';

describe('parseNames', () => {
  it('splits lines, trims and single-spaces', () => {
    expect(parseNames("  God's   Plan \r\n\nTum Hi Ho\n").names).toEqual([
      "God's Plan",
      'Tum Hi Ho',
    ]);
  });
  it('drops repeats whatever the capitalisation', () => {
    expect(parseNames('Drake\ndrake\nDRAKE \nMitski').names).toEqual(['Drake', 'Mitski']);
  });
  it('keeps at most the maximum and counts the rest', () => {
    const text = Array.from({ length: MAX_NAMES + 3 }, (_, i) => `Name ${i}`).join('\n');
    const out = parseNames(text);
    expect(out.names).toHaveLength(MAX_NAMES);
    expect(out.dropped).toBe(3);
  });
  it('copes with nothing', () => {
    expect(parseNames('')).toEqual({ names: [], dropped: 0 });
    expect(parseNames(undefined).names).toEqual([]);
    expect(parseNames('  \n \n').names).toEqual([]);
  });
  it('cuts very long lines', () => {
    expect(parseNames('x'.repeat(300)).names[0]).toHaveLength(100);
  });
});

describe('choices', () => {
  const a = { provider: 'itunes', kind: 'song', providerId: '1' };
  it('keys a result by provider, kind and id', () => {
    expect(resultKey(a)).toBe('itunes:song:1');
  });
  it('pre-selects the first result, or nothing', () => {
    expect(defaultChoice([a, { ...a, providerId: '2' }])).toBe('itunes:song:1');
    expect(defaultChoice([])).toBeNull();
    expect(defaultChoice(undefined)).toBeNull();
  });
});

describe('outcomeText', () => {
  it('says what an artist, album, film and a plain item brought', () => {
    expect(outcomeText({ created: true, counts: { songs: 58, albums: 9 }, related: [] })).toBe(
      'Added, with 58 songs and 9 albums',
    );
    expect(outcomeText({ created: true, counts: { songs: 1 }, related: [] })).toBe(
      'Added, with 1 song',
    );
    expect(
      outcomeText({
        created: true,
        counts: null,
        related: [{ created: true, item: { title: 'Wim Wenders' } }],
      }),
    ).toBe('Added, with Wim Wenders');
    expect(outcomeText({ created: true, counts: null, related: [] })).toBe('Added');
  });
  it('does not name a director who was already there', () => {
    expect(
      outcomeText({
        created: true,
        counts: null,
        related: [{ created: false, item: { title: 'Wim Wenders' } }],
      }),
    ).toBe('Added');
  });
  it('reports what already existed, and a lift', () => {
    expect(outcomeText({ created: false, boosted: 0 })).toBe('Already in the catalogue');
    expect(outcomeText({ created: false, boosted: 2 })).toBe(
      'Already in the catalogue — lifted slightly',
    );
  });
});

describe('tallies', () => {
  const rows = [
    { choice: 'a', outcome: { created: true } },
    { choice: 'b', outcome: { created: false } },
    { choice: 'c', outcome: { error: 'boom' } },
    { choice: null, outcome: null },
    { choice: 'd', outcome: null },
  ];
  it('counts added, existing, failed and skipped', () => {
    expect(summarize(rows)).toEqual({ added: 1, existing: 1, failed: 1, skipped: 1 });
  });
  it('counts what is left to add: chosen and not done, failures included', () => {
    expect(pendingCount(rows)).toBe(2);
  });
});
