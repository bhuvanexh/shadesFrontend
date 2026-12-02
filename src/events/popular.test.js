import { describe, expect, it } from 'vitest';
import { mix, popularOrder } from './popular';

const items = [
  { id: 'a', n: 0 },
  { id: 'b', n: 3 },
  { id: 'c', n: 0 },
  { id: 'd', n: 1 },
  { id: 'e', n: 0 },
  { id: 'f', n: 3 },
];
const opts = (seed, tie) => ({ count: (x) => x.n, id: (x) => x.id, seed, tie });

describe('popularOrder', () => {
  it('puts what people are going to first, most first, with a tiebreak', () => {
    const out = popularOrder(items, opts(1, (a, b) => b.id.localeCompare(a.id))).map((x) => x.id);
    expect(out.slice(0, 3)).toEqual(['f', 'b', 'd']);
    expect(out.slice(3).sort()).toEqual(['a', 'c', 'e']);
  });
  it('the rest is in a random order that is the same for the same seed', () => {
    const rest = (seed) => popularOrder(items, opts(seed)).slice(3).map((x) => x.id);
    expect(rest(7)).toEqual(rest(7));
    const seen = new Set(Array.from({ length: 40 }, (_, s) => rest(s).join('')));
    expect(seen.size).toBeGreaterThan(1); // different seeds give different orders
  });
  it('does not change the input, and handles an empty list', () => {
    const copy = [...items];
    popularOrder(items, opts(3));
    expect(items).toEqual(copy);
    expect(popularOrder([], opts(3))).toEqual([]);
  });
  it('mix is a stable number in [0, 1)', () => {
    expect(mix('abc', 5)).toBe(mix('abc', 5));
    expect(mix('abc', 5)).toBeGreaterThanOrEqual(0);
    expect(mix('abc', 5)).toBeLessThan(1);
  });
});
