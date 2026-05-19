export const PAGE_TRANSITION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -8 },
  transition: { duration: 0.3, ease: 'easeOut' },
};

export const DRAWER_SLIDE = {
  initial: { x: '100%' },
  animate: { x: 0 },
  exit:    { x: '100%' },
  transition: { type: 'spring', stiffness: 300, damping: 30 },
};

export const BOTTOM_DRAWER_SLIDE = {
  initial: { y: '100%' },
  animate: { y: 0 },
  exit:    { y: '100%' },
  transition: { type: 'spring', stiffness: 300, damping: 30 },
};

export const FADE_IN = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.2 },
};

export const LABEL_SWAP = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit:    { opacity: 0, scale: 0.95 },
  transition: { duration: 0.4 },
};
