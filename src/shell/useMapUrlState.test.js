import { describe, expect, it } from 'vitest';
import { nextSearch, parseMapState } from './useMapUrlState';

const p = (s) => new URLSearchParams(s);
const EMPTY = { mode: 'people', shade: 'all', event: null, person: null, area: null };

describe('map URL state', () => {
  it('defaults to people mode, all shades, nothing open', () => {
    expect(parseMapState(p(''))).toEqual(EMPTY);
  });

  it('reads valid values and ignores junk', () => {
    expect(parseMapState(p('mode=events&shade=film&event=abc'))).toEqual({
      ...EMPTY,
      mode: 'events',
      shade: 'film',
      event: 'abc',
    });
    expect(parseMapState(p('mode=moon&shade=hobbies&person=<script>'))).toEqual(EMPTY);
  });

  it('keeps an event only in events mode, and a person or area only in people mode', () => {
    expect(parseMapState(p('mode=people&event=abc')).event).toBeNull();
    expect(parseMapState(p('person=a1&area=8661')).person).toBe('a1');
    expect(parseMapState(p('mode=events&person=a1')).person).toBeNull();
    expect(nextSearch(p('mode=events&event=abc'), { mode: 'people' })).toBe('');
    expect(nextSearch(p('person=a1&area=x'), { mode: 'events' })).toBe('?mode=events');
  });

  it('omits defaults so plain links stay short', () => {
    expect(nextSearch(p(''), { mode: 'people', shade: 'all' })).toBe('');
    expect(nextSearch(p(''), { mode: 'events', shade: 'music' })).toBe('?mode=events&shade=music');
    expect(nextSearch(p('mode=events&event=x'), { event: null })).toBe('?mode=events');
    expect(nextSearch(p('shade=film'), { person: 'a1' })).toBe('?shade=film&person=a1');
  });
});
