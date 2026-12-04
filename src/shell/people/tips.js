// First-run tips on the People globe (Phase 36): three short hints, shown once per device to a
// signed-in person when nothing else is open. Remembered in localStorage (a convenience only: if
// storage is blocked they simply show again next visit).
export const TIPS_KEY = 'shades_tips_seen_v1';

export const TIPS = [
  {
    title: 'what each area loves',
    text: 'Every label is a pick people in that area love. Tap one to see who’s there.',
  },
  {
    title: 'every dot is a person',
    text: 'Zoom in and tap a dot to see their picks and how well you match.',
  },
  {
    title: 'filter by shade',
    text: 'The chips up top switch the globe between Music, Film and Books.',
  },
];

export const tipsSeen = () => {
  try {
    return window.localStorage.getItem(TIPS_KEY) === '1';
  } catch {
    return false;
  }
};
export const markTipsSeen = () => {
  try {
    window.localStorage.setItem(TIPS_KEY, '1');
  } catch {
    /* storage blocked: they show again next visit */
  }
};
