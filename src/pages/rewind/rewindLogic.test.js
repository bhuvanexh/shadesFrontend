import { describe, expect, it } from 'vitest';
import {
  chartPath,
  hundredThen,
  listsWithItem,
  rupees,
  step,
  swipeDirection,
  tapDirection,
  timesMore,
} from './rewindLogic';

describe('story navigation', () => {
  it('steps within bounds and reports the end', () => {
    expect(step(0, 3, 1)).toEqual({ index: 1, done: false });
    expect(step(2, 3, 1)).toEqual({ index: 2, done: true });
    expect(step(0, 3, -1)).toEqual({ index: 0, done: false });
    expect(step(0, 0, 1)).toEqual({ index: 0, done: true });
  });

  it('reads taps and swipes', () => {
    expect(tapDirection(50, 390)).toBe(-1);
    expect(tapDirection(200, 390)).toBe(1);
    expect(swipeDirection(-80, 10)).toBe(1);
    expect(swipeDirection(80, 10)).toBe(-1);
    expect(swipeDirection(30, 0)).toBe(0);
    expect(swipeDirection(-80, 120)).toBe(0); // mostly vertical
  });
});

describe('numbers', () => {
  it('formats rupees the Indian way', () => {
    expect(rupees(48651, 0)).toBe('₹48,651');
    expect(rupees(130000, 0)).toBe('₹1,30,000');
    expect(rupees(23.94)).toBe('₹23.94');
    expect(rupees(null)).toBe('—');
  });

  it('compares then and now', () => {
    expect(timesMore(4045, 130000)).toBe('32×');
    expect(timesMore(41.26, 88.1)).toBe('2.1×');
    expect(timesMore(null, 5)).toBeNull();
    const pts = [
      { year: 1998, value: 25 },
      { year: 2026, value: 100 },
    ];
    expect(hundredThen(pts, 1998, 2026)).toBe(400);
    expect(hundredThen(pts, 2000, 2026)).toBeNull();
  });
});

describe('chartPath', () => {
  it('scales points into the box', () => {
    const { d, dots, min, max } = chartPath(
      [
        { year: 2000, value: 10 },
        { year: 1995, value: 0 },
        { year: 2005, value: 20 },
      ],
      { width: 100, height: 50, pad: 0 },
    );
    expect(min).toBe(0);
    expect(max).toBe(20);
    expect(dots.map((p) => [p.x, p.y])).toEqual([
      [0, 50],
      [50, 25],
      [100, 0],
    ]);
    expect(d).toBe('M0.0 50.0 L50.0 25.0 L100.0 0.0');
  });

  it('needs two points', () => {
    expect(chartPath([{ year: 2000, value: 1 }], { width: 10, height: 10 }).d).toBe('');
  });
});

describe('listsWithItem', () => {
  const ghajini = { kind: 'film', provider: 'tmdb', providerId: '1' };
  const filmShade = (ids) => ({
    shade: 'film',
    lists: {
      films: ids.map((id) => ({ item: { provider: 'tmdb', providerId: id, title: id } })),
      directors: [{ item: { provider: 'text', title: 'Someone' } }],
    },
  });

  it('adds to the end of the right list, keeping everything else', () => {
    const r = listsWithItem([filmShade(['9'])], ghajini);
    expect(r).toEqual({
      status: 'add',
      shade: 'film',
      lists: {
        films: [
          { provider: 'tmdb', providerId: '9' },
          { provider: 'tmdb', providerId: '1' },
        ],
        directors: [{ text: 'Someone' }],
      },
    });
  });

  it('starts a shade the person has not filled', () => {
    expect(listsWithItem([], ghajini)).toMatchObject({
      status: 'add',
      lists: { films: [{ provider: 'tmdb', providerId: '1' }] },
    });
  });

  it('knows when it is already there, full, or not addable', () => {
    expect(listsWithItem([filmShade(['1'])], ghajini).status).toBe('already');
    expect(listsWithItem([filmShade(['2', '3', '4', '5', '6'])], ghajini).status).toBe('full');
    expect(listsWithItem([], { kind: 'film', provider: 'text', title: 'x' }).status).toBe(
      'unsupported',
    );
    expect(listsWithItem([], null).status).toBe('unsupported');
  });
});
