import introConfig from './introConfig';

// When the intro shows, and what it hands to the map (spec §16, §7.1).

const SHADE_CHIPS = ['music', 'film', 'books'];

export const hasSeenIntro = () => {
  try {
    return localStorage.getItem(introConfig.storageKey) === '1';
  } catch {
    return false; // storage disabled: the intro plays, and plays again next time
  }
};

export const markIntroSeen = () => {
  try {
    localStorage.setItem(introConfig.storageKey, '1');
  } catch {
    /* non-fatal */
  }
};

/**
 * Pure. The intro shows on the first visit to the globe itself, or when replayed (?intro=1).
 * A first visit through a shared link (a profile, an event, an Interlinked test, any panel) goes
 * straight to what was shared; the intro waits for the next plain visit.
 */
export const shouldShowIntro = ({ pathname, search }, seen) => {
  const params = new URLSearchParams(search);
  if (params.get('intro') === '1') return true;
  if (seen) return false;
  if (pathname !== '/') return false;
  return !['event', 'person', 'area'].some((key) => params.has(key));
};

/** Pure. The map's chips pick one shade: one pick selects it; none or several → All. */
export const chipForPicks = (picks = []) => {
  const valid = [...new Set(picks)].filter((id) => SHADE_CHIPS.includes(id));
  return valid.length === 1 ? valid[0] : 'all';
};

/**
 * Pure. Splits a title around the word to highlight (case-insensitive, every occurrence):
 * ("Pick your shade", "shade") → [{ text: "Pick your ", hot: false }, { text: "shade", hot: true }].
 */
export const splitHighlight = (title, word) => {
  const text = String(title ?? '');
  if (!word) return [{ text, hot: false }];
  const escaped = String(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text
    .split(new RegExp(`(${escaped})`, 'i'))
    .filter(Boolean)
    .map((part) => ({ text: part, hot: part.toLowerCase() === String(word).toLowerCase() }));
};
