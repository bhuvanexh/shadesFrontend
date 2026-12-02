import { describe, expect, it } from 'vitest';
import { nextSearch, parseMapState, parseTypes } from './useMapUrlState';

const p = (s) => new URLSearchParams(s);
const EMPTY = {
  mode: 'people',
  shade: 'all',
  event: null,
  when: 'upcoming',
  types: [],
  price: null,
  person: null,
  area: null,
  list: null,
};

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

  it('keeps the events window (all upcoming is the default and omitted)', () => {
    expect(parseMapState(p('mode=events&when=weekend')).when).toBe('weekend');
    expect(parseMapState(p('mode=events&when=someday')).when).toBe('upcoming');
    expect(parseMapState(p('mode=events&when=today')).when).toBe('today');
    expect(parseMapState(p('when=weekend')).when).toBe('upcoming');
    expect(nextSearch(p('mode=events'), { when: 'tomorrow' })).toBe('?mode=events&when=tomorrow');
    expect(nextSearch(p('mode=events&when=tomorrow'), { when: 'upcoming' })).toBe('?mode=events');
    expect(nextSearch(p('mode=events&when=weekend'), { mode: 'people' })).toBe('');
    expect(parseMapState(p('mode=events&event=6b059f6878b7885c8205fa35_20261128')).event).toBe(
      '6b059f6878b7885c8205fa35_20261128',
    );
  });

  it('keeps the people list (in view / near me) in People mode only', () => {
    expect(parseMapState(p('list=near')).list).toBe('near');
    expect(parseMapState(p('list=everyone')).list).toBeNull();
    expect(parseMapState(p('mode=events&list=view')).list).toBeNull();
    expect(nextSearch(p('list=view'), { mode: 'events' })).toBe('?mode=events');
    expect(nextSearch(p('shade=music'), { list: 'view' })).toBe('?shade=music&list=view');
  });

  it('keeps the price filter and the 7-day window in Events mode only (Phase 11)', () => {
    expect(parseMapState(p('mode=events&price=free')).price).toBe('free');
    expect(parseMapState(p('mode=events&price=cheap')).price).toBeNull();
    expect(parseMapState(p('price=free')).price).toBeNull();
    expect(parseMapState(p('mode=events&when=week')).when).toBe('week');
    expect(nextSearch(p('mode=events&price=paid'), { mode: 'people' })).toBe('');
  });

  it('keeps several event types in Events mode only', () => {
    expect(parseMapState(p('mode=events&types=a1,b2,a1')).types).toEqual(['a1', 'b2']);
    expect(parseMapState(p('types=a1')).types).toEqual([]);
    expect(parseTypes('a1,<x>,,b2')).toEqual(['a1', 'b2']);
    expect(nextSearch(p('mode=events'), { types: 'a1,b2' })).toBe('?mode=events&types=a1%2Cb2');
    expect(nextSearch(p('mode=events&types=a1'), { types: null })).toBe('?mode=events');
    expect(nextSearch(p('mode=events&types=a1'), { mode: 'people' })).toBe('');
  });
});

describe('visitors (Phase 23)', () => {
  it('read as Events, whatever the link says, because People needs an account', () => {
    expect(parseMapState(p(''), { signedIn: false }).mode).toBe('events');
    expect(parseMapState(p('mode=people&area=8661'), { signedIn: false })).toMatchObject({
      mode: 'events',
      area: null,
    });
    expect(parseMapState(p('mode=events&event=abc'), { signedIn: false }).event).toBe('abc');
    expect(parseMapState(p(''), { signedIn: true }).mode).toBe('people');
  });
});
