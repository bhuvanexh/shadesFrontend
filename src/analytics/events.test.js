import { describe, expect, it } from 'vitest';
import { EVENT_PROPS, cleanEvent, optedOut, scrubPath } from './events';
import { EVENTS } from './track';

describe('analytics events', () => {
  it('has the 16 Phase 9 events, 2 from Phase 36, 1 from Phase 37, 2 from Phase 40 and 7 from Phase 55, each with a constant', () => {
    expect(Object.keys(EVENT_PROPS)).toHaveLength(28);
    expect(EVENTS.FIST_BUMP_SENT).toBe('fist_bump_sent');
    expect(Object.values(EVENTS)).toEqual(Object.keys(EVENT_PROPS));
  });

  it('keeps only allowed properties and values', () => {
    expect(cleanEvent('account_created', { kind: 'google', email: 'a@b.c' })).toEqual({
      name: 'account_created',
      data: { kind: 'google' },
    });
    expect(cleanEvent('shade_picked', { shade: 'jazz' })).toEqual({
      name: 'shade_picked',
      data: {},
    });
    expect(cleanEvent('fist_bump_sent', { toUserId: 'abc', note: 'hi' })).toEqual({
      name: 'fist_bump_sent',
      data: {},
    });
    expect(cleanEvent('test_opened', undefined)).toEqual({ name: 'test_opened', data: {} });
  });

  it('drops unknown events', () => {
    expect(cleanEvent('page_view', {})).toBeNull();
  });
});

describe('scrubPath', () => {
  it('replaces identifiers and drops query and hash', () => {
    expect(scrubPath('/u/riya_reads')).toBe('/u/:username');
    expect(scrubPath('/i/abcd1234?x=1')).toBe('/i/:code');
    expect(scrubPath('/i/results/zz99')).toBe('/i/results/:id');
    expect(scrubPath('/e/123_20261124')).toBe('/e/:id');
    expect(scrubPath('/shades/music/edit')).toBe('/shades/:shade/edit');
    expect(scrubPath('/?person=abc#x')).toBe('/');
    expect(scrubPath('/base')).toBe('/base');
    expect(scrubPath('/g/delhi-comedy-club')).toBe('/g/:slug');
    expect(scrubPath('/q/abcd2345')).toBe('/q/:code');
    expect(scrubPath('/v/abcd23456')).toBe('/v/:code');
    expect(scrubPath('/chaar/12')).toBe('/chaar/12');
  });
});

describe('optedOut', () => {
  it('honours Global Privacy Control and Do Not Track', () => {
    expect(optedOut({ globalPrivacyControl: true }, {})).toBe(true);
    expect(optedOut({ doNotTrack: '1' }, {})).toBe(true);
    expect(optedOut({}, { doNotTrack: '1' })).toBe(true);
    expect(optedOut({ doNotTrack: '0' }, {})).toBe(false);
  });
});
