import { describe, expect, it } from 'vitest';
import { keyboardInset } from './useKeyboardInset';

describe('keyboardInset (Phase 38c)', () => {
  it('is the part of the window the keyboard covers', () => {
    expect(keyboardInset({ innerHeight: 844, vvHeight: 500, vvOffsetTop: 0 })).toBe(344);
  });
  it('counts a scrolled visual viewport (iOS pans the page up)', () => {
    expect(keyboardInset({ innerHeight: 844, vvHeight: 500, vvOffsetTop: 120 })).toBe(224);
  });
  it('is never negative and 0 with no keyboard', () => {
    expect(keyboardInset({ innerHeight: 844, vvHeight: 844, vvOffsetTop: 0 })).toBe(0);
    expect(keyboardInset({ innerHeight: 800, vvHeight: 844, vvOffsetTop: 0 })).toBe(0);
  });
});
