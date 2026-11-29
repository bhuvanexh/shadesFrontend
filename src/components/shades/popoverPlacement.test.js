import { describe, expect, it } from 'vitest';
import { placePopover } from './popoverPlacement';

const viewport = { width: 390, height: 844 };
const size = { width: 300, height: 200 };
const row = (over) => ({ left: 24, top: 300, bottom: 348, ...over });

describe('placePopover', () => {
  it('opens below the row, left edges lined up', () => {
    expect(placePopover({ anchor: row(), size, viewport })).toEqual({
      left: 24,
      top: 356,
      placement: 'below',
    });
  });
  it('opens above when there is no room below but room above', () => {
    const p = placePopover({ anchor: row({ top: 700, bottom: 748 }), size, viewport });
    expect(p.placement).toBe('above');
    expect(p.top).toBe(700 - 8 - 200);
  });
  it('pulls the popover back inside the right edge', () => {
    const p = placePopover({ anchor: row({ left: 200 }), size, viewport });
    expect(p.left).toBe(390 - 300 - 8);
  });
  it('never starts left of the margin', () => {
    expect(placePopover({ anchor: row({ left: -40 }), size, viewport }).left).toBe(8);
  });
  it('stays on screen when neither side fits (picks the larger side, clamped)', () => {
    const tall = { width: 300, height: 700 };
    const p = placePopover({ anchor: row({ top: 400, bottom: 448 }), size: tall, viewport });
    expect(p.top).toBeGreaterThanOrEqual(8);
    expect(p.top + 700).toBeLessThanOrEqual(844 - 8);
  });
  it('copes with a popover wider than the viewport', () => {
    const p = placePopover({ anchor: row(), size: { width: 500, height: 100 }, viewport });
    expect(p.left).toBe(8);
  });
});
