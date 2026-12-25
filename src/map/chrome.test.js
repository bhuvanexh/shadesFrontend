import { describe, expect, it } from 'vitest';
import { isUnder, mapChrome } from './chrome';

const box = (x, y, w = 140, h = 36) => ({ x1: x - w / 2, x2: x + w / 2, y1: y - h, y2: y });
const phone = { width: 390, height: 844 };

describe('labels under the map buttons', () => {
  it('leaves out a sign that slides under the round buttons on a phone', () => {
    const areas = mapChrome({ ...phone, mode: 'events' });
    expect(isUnder(box(330, 190), areas)).toBe(true);
    expect(isUnder(box(330, 300), areas)).toBe(false);
    expect(isUnder(box(200, 190), areas)).toBe(false);
  });

  it('keeps clear of the top bar and the events bar', () => {
    const areas = mapChrome({ ...phone, mode: 'events' });
    expect(isUnder(box(100, 80), areas)).toBe(true);
    expect(isUnder(box(200, 800), areas)).toBe(true);
    expect(isUnder(box(200, 740), areas)).toBe(false);
  });

  it('only blocks the middle of the bottom edge on a desktop', () => {
    const areas = mapChrome({ width: 1440, height: 900, mode: 'events' });
    expect(isUnder(box(720, 870), areas)).toBe(true);
    expect(isUnder(box(200, 870), areas)).toBe(false);
  });

  it('allows for the third button on the People globe', () => {
    expect(isUnder(box(330, 290, 168, 46), mapChrome({ ...phone, mode: 'people' }))).toBe(true);
    expect(isUnder(box(330, 330, 168, 46), mapChrome({ ...phone, mode: 'people' }))).toBe(false);
  });
});
