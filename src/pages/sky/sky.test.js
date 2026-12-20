import { describe, expect, it } from 'vitest';
import { colorFor, gone, headAt, hitTest, newPath, stillSpot } from './meteors';
import { ago, burnsOut, caughtBy, sendBody, sendError, skyCount, textParts } from './skyLogic';

const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe('meteor paths', () => {
  it('fall downwards, mostly leftwards, and take 7–11 s to cross', () => {
    for (let i = 0; i < 50; i += 1) {
      const p = newPath(390, 844);
      expect(p.dy).toBeGreaterThan(0);
      const seconds = Math.hypot(390, 844) / p.speed;
      expect(seconds).toBeGreaterThanOrEqual(7);
      expect(seconds).toBeLessThanOrEqual(11);
    }
    expect(newPath(390, 844, seq(0.1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5)).dx).toBeLessThan(0);
    expect(newPath(390, 844, seq(0.9, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5)).dx).toBeGreaterThan(0);
  });
  it('a meteor is gone once its tail has left the screen', () => {
    const p = { x0: 400, y0: -30, dx: -0.8, dy: 0.6, speed: 100, length: 120 };
    expect(gone(p, 0, 390, 844)).toBe(false);
    expect(headAt(p, 2)).toEqual({ x: 240, y: 90 });
    expect(gone(p, 20, 390, 844)).toBe(true);
  });
});

describe('catching by tap', () => {
  const m = { id: 'a', x: 200, y: 300, dx: -0.8, dy: 0.6, length: 120 };
  it('a tap near the head or along the tail catches it; far away does not', () => {
    expect(hitTest([m], 205, 305)?.id).toBe('a');
    expect(hitTest([m], 200 + 0.8 * 50, 300 - 0.6 * 50)?.id).toBe('a');
    expect(hitTest([m], 20, 700)).toBeNull();
  });
  it('picks the nearest of two', () => {
    const b = { ...m, id: 'b', x: 230 };
    expect(hitTest([m, b], 228, 300)?.id).toBe('b');
  });
});

describe('stable looks', () => {
  it('colour and still position depend only on the id', () => {
    expect(colorFor('abc')).toBe(colorFor('abc'));
    expect(stillSpot('abc', 390, 844)).toEqual(stillSpot('abc', 390, 844));
    const s = stillSpot('65f0c0ffee', 390, 844);
    expect(s.y).toBeLessThan(844 * 0.55);
  });
});

describe('sky words', () => {
  const now = Date.UTC(2026, 11, 20, 12);
  it('ages and burn-out', () => {
    expect(ago(now - 30 * 1000, now)).toBe('just now');
    expect(ago(now - 2 * 864e5, now)).toBe('2 days ago');
    expect(burnsOut(now + 3.5 * 864e5, now)).toBe('burns out in 3 days');
    expect(burnsOut(now + 3600e3, now)).toBe('burns out today');
    expect(burnsOut(now - 1, now)).toBe('burnt out');
  });
  it('counts', () => {
    expect(caughtBy(0)).toMatch(/nobody/);
    expect(caughtBy(1)).toBe('caught by 1 person');
    expect(skyCount(0)).toMatch(/clear/);
    expect(skyCount(37)).toBe('37 stars over Delhi');
  });
  it('tidies the body and explains refusals', () => {
    expect(sendBody({ title: '  Watch   this ', line: ' ok ' })).toEqual({
      title: 'Watch this',
      line: 'ok',
    });
    expect(sendError({ response: { status: 429 } })).toMatch(/5 stars/);
    expect(
      sendError({ response: { status: 400, data: { message: 'No phone numbers on stars.' } } }),
    ).toBe('No phone numbers on stars.');
    expect(sendError(new Error('offline'))).toMatch(/connection/);
  });
  it('only known sites become links', () => {
    expect(textParts('see https://youtu.be/x.')).toEqual([
      { text: 'see ' },
      { text: 'https://youtu.be/x', href: 'https://youtu.be/x' },
      { text: '.' },
    ]);
    expect(textParts('https://evil.example/x')[0]).not.toHaveProperty('href');
  });
});
