import { describe, expect, it } from 'vitest';
import { nextSearch, parseMapState } from './useMapUrlState';

const p = (s) => new URLSearchParams(s);

describe('map URL state', () => {
  it('defaults to people mode, all shades, no event', () => {
    expect(parseMapState(p(''))).toEqual({ mode: 'people', shade: 'all', event: null });
  });

  it('reads valid values and ignores junk', () => {
    expect(parseMapState(p('mode=events&shade=film&event=abc'))).toEqual({
      mode: 'events',
      shade: 'film',
      event: 'abc',
    });
    expect(parseMapState(p('mode=moon&shade=hobbies'))).toEqual({
      mode: 'people',
      shade: 'all',
      event: null,
    });
  });

  it('only keeps an event in events mode', () => {
    expect(parseMapState(p('mode=people&event=abc')).event).toBeNull();
    expect(nextSearch(p('mode=events&event=abc'), { mode: 'people' })).toBe('');
  });

  it('omits defaults so plain links stay short', () => {
    expect(nextSearch(p(''), { mode: 'people', shade: 'all' })).toBe('');
    expect(nextSearch(p(''), { mode: 'events', shade: 'music' })).toBe('?mode=events&shade=music');
    expect(nextSearch(p('mode=events&event=x'), { event: null })).toBe('?mode=events');
  });
});
