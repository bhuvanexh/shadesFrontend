// Crop maths for scripts/build-avatars.mjs (pure, unit-tested).

/**
 * The square to keep from a width × height image, clamped inside it so a crop never goes past an
 * edge. x / y = crop centre as a fraction of width / height; zoom 1 = the largest square that
 * fits, 2 = half that side. Zoom below 1 is treated as 1 (never pads or upscales).
 */
export const cropBox = (width, height, { x = 0.5, y = 0.5, zoom = 1 } = {}) => {
  const side = Math.round(Math.min(width, height) / Math.max(1, zoom));
  const left = Math.round(Math.min(Math.max(x * width - side / 2, 0), width - side));
  const top = Math.round(Math.min(Math.max(y * height - side / 2, 0), height - side));
  return { left, top, width: side, height: side };
};
