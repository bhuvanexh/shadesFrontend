import { WINDOWS, windowFor } from './time';

// The numbers on the When menu in the Plans panel ("Today (18)"). All five come from the one
// "all upcoming" request: every other window sits inside it. They follow the Kind and Price filters
// so each number matches the list you'd see. Pure; unit-tested.

/**
 * Occurrences (from GET /events?window=upcoming) → { upcoming, today, tomorrow, weekend, week } counts. An
 * occurrence counts for a window when it overlaps it and hasn't ended yet.
 */
export const windowCounts = (
  occurrences = [],
  { types = [], price = null, now = new Date() } = {},
) => {
  const kept = occurrences.filter((o) => {
    if (new Date(o.endsAt) <= now) return false;
    if (types.length && !types.includes(String(o.type?._id))) return false;
    if (price && (o.price?.kind || 'unknown') !== price) return false;
    return true;
  });
  return Object.fromEntries(
    WINDOWS.map((name) => {
      const { from, to } = windowFor(name, now);
      const n = kept.filter((o) => new Date(o.startsAt) < to && new Date(o.endsAt) > from).length;
      return [name, n];
    }),
  );
};
