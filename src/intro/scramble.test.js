import { describe, expect, it } from 'vitest';
import { GLYPHS, scrambleFrame } from './scramble';

// Deterministic "random" for repeatable frames.
const seeded = (seed = 7) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};
const text = (frame) => frame.map((c) => c.ch).join('');

describe('scrambleFrame', () => {
  it('starts at the old length and ends exactly on the new word', () => {
    expect(scrambleFrame('lonely', 'lost', 0, seeded())).toHaveLength(6);
    expect(text(scrambleFrame('lonely', 'lost', 1, seeded()))).toBe('lost');
    expect(text(scrambleFrame('', 'you look', 1.4, seeded()))).toBe('you look');
  });

  it('eases the length between the two words', () => {
    const lengths = [0, 0.2, 0.4, 0.6, 0.8].map((t) => scrambleFrame('lost', 'lonely', t).length);
    expect(lengths[0]).toBe(4);
    expect(lengths.at(-1)).toBe(6);
    lengths.slice(1).forEach((n, i) => expect(n).toBeGreaterThanOrEqual(lengths[i]));
  });

  it('locks characters left to right and never unlocks them', () => {
    let before = 0;
    for (let t = 0; t <= 1; t += 0.05) {
      const frame = scrambleFrame('lonely', 'lost', t, seeded());
      const locked = frame.findIndex((c) => !c.locked);
      const count = locked === -1 ? frame.length : locked;
      expect(frame.slice(0, count).every((c) => c.locked)).toBe(true);
      expect(count).toBeGreaterThanOrEqual(before);
      before = count;
    }
  });

  it('keeps spaces and draws noise from the glyph set', () => {
    const frame = scrambleFrame('', 'you look', 0.3, seeded(3));
    expect(frame[3]).toEqual({ ch: ' ', locked: true, tone: 0 });
    frame
      .filter((c) => !c.locked)
      .forEach((c) => {
        expect(GLYPHS).toContain(c.ch);
        expect(c.tone).toBeGreaterThanOrEqual(0);
        expect(c.tone).toBeLessThan(4);
      });
  });
});
