// The first-run tip on the People globe (Phase 36; one line since Phase 56), shown once per device to a
// signed-in person when nothing else is open. Remembered in localStorage (a convenience only: if
// storage is blocked it simply shows again next visit).
export const TIPS_KEY = 'shades_tips_seen_v1';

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
    /* storage blocked: it shows again next visit */
  }
};
