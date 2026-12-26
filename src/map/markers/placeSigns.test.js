import { describe, expect, it } from 'vitest';
import { placeSigns } from './placeSigns';

const at = (key, x, cluster = false) => ({
  key,
  props: { cluster },
  box: { x1: x, x2: x + 100, y1: 0, y2: 40 },
});
const keys = (list) => list.map((s) => s.key);

describe('placeSigns', () => {
  it('drops a sign that would cover a more important one, and keeps the rest', () => {
    expect(keys(placeSigns([at('a', 0), at('b', 60), at('c', 120)], 9))).toEqual(['a', 'c']);
  });
  it('always shows count pills', () => {
    expect(keys(placeSigns([at('p', 0, true), at('q', 40, true), at('b', 20)], 9))).toEqual([
      'p',
      'q',
    ]);
  });
  it('stops at the cap (spec §17: DOM markers)', () => {
    expect(placeSigns([at('a', 0), at('b', 200), at('c', 400)], 2)).toHaveLength(2);
  });
});
