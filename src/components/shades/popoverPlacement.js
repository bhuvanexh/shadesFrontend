// Where a small popover goes next to the row that opened it (Phase 12c). Pure, so it is unit-tested.

/**
 * `anchor` is the row's rectangle in viewport coordinates, `size` the popover's own size.
 * Opens below the row when it fits there, else above, else wherever there is more room (clamped to
 * the viewport). Left edge lines up with the row, then is pulled back inside the viewport.
 * → { left, top, placement: 'below' | 'above' }
 */
export const placePopover = ({ anchor, size, viewport, gap = 8, margin = 8 }) => {
  const maxLeft = Math.max(margin, viewport.width - size.width - margin);
  const left = Math.min(Math.max(anchor.left, margin), maxLeft);
  const roomBelow = viewport.height - anchor.bottom - gap - margin;
  const roomAbove = anchor.top - gap - margin;
  const below = roomBelow >= size.height || roomBelow >= roomAbove;
  const rawTop = below ? anchor.bottom + gap : anchor.top - gap - size.height;
  const maxTop = Math.max(margin, viewport.height - size.height - margin);
  return {
    left,
    top: Math.min(Math.max(rawTop, margin), maxTop),
    placement: below ? 'below' : 'above',
  };
};
