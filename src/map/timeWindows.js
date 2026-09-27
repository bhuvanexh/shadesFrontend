// Time filters. PRODUCT.md §4.3 — all windows are IST.
//
//   Tonight       now → 05:00 next day
//   Tomorrow      05:00 → 05:00
//   This weekend  Fri 17:00 → Mon 05:00
//
// In Phase 3 the server resolves these from `from`/`to` query params so the client
// never reasons about timezone boundaries. Until then this module is the one place
// that does, so the swap is a single deletion.
//
// OPEN QUESTION (ROADMAP #1): §4.3 gives "Tonight" and "Today" the same window and
// "Today" is not one of the three chips. Treated here as a RELABEL of the same
// window — "Tonight" late at night, "Today" otherwise — since that is the reading
// that needs no extra chip. Revisit once decided.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Date + weekday as they are in Delhi. */
const istParts = (now) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const dowNames = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    y: Number(get('year')),
    m: Number(get('month')),
    d: Number(get('day')),
    hour: Number(get('hour')) % 24,
    dow: dowNames[get('weekday')] ?? 0,
  };
};

const istAt = (p, dayOffset, hh, mm = 0) =>
  new Date(Date.UTC(p.y, p.m - 1, p.d + dayOffset, hh, mm) - IST_OFFSET_MS);

export const TIME_FILTERS = ['tonight', 'tomorrow', 'weekend'];

/**
 * Label for the "tonight" chip. Between 00:00 and 04:59 IST the day has not
 * rolled over yet in how people talk about it, so "Tonight" reads right; the rest
 * of the day, "Today" is the honest word for now → 05:00.
 */
export const tonightLabel = (now = new Date()) => {
  const { hour } = istParts(now);
  return hour >= 0 && hour < 5 ? 'Tonight' : hour >= 17 ? 'Tonight' : 'Today';
};

/** Resolve a filter id to { from, to } as Dates. */
export const windowFor = (filter, now = new Date()) => {
  const p = istParts(now);

  if (filter === 'tomorrow') {
    // Before 05:00 the calendar day has rolled over but the night has not: at 2am on
    // Monday you are still in "Sunday night". So the product's today ends at 05:00,
    // and tomorrow is the CURRENT calendar day from 05:00.
    //
    // This keeps tonight and tomorrow contiguous. Using +1 unconditionally would
    // leave the whole of the current daytime unreachable by any chip.
    const dayOffset = p.hour < 5 ? 0 : 1;
    return { from: istAt(p, dayOffset, 5), to: istAt(p, dayOffset + 1, 5) };
  }

  if (filter === 'weekend') {
    // Days until Friday. If it is already the weekend (Fri after 17:00, Sat, or Sun
    // before 05:00 Mon), show the remainder of THIS weekend rather than the next.
    const daysToFri = (5 - p.dow + 7) % 7;
    const inWeekend =
      (p.dow === 5 && p.hour >= 17) || p.dow === 6 || (p.dow === 0 && p.hour < 5);

    const friOffset = inWeekend ? (p.dow === 0 ? -2 : p.dow === 6 ? -1 : 0) : daysToFri;
    const from = inWeekend ? now : istAt(p, friOffset, 17);
    const to = istAt(p, friOffset + 3, 5); // Fri +3 days = Monday 05:00
    return { from, to };
  }

  // 'tonight' (and the default): now → 05:00 next day.
  const to = p.hour < 5 ? istAt(p, 0, 5) : istAt(p, 1, 5);
  return { from: now, to };
};

/** Does an event fall inside a window, and is it not already over? */
export const inWindow = (event, { from, to }, now = new Date()) => {
  const starts = new Date(event.startsAt);
  const ends = event.endsAt
    ? new Date(event.endsAt)
    : new Date(starts.getTime() + 3 * 60 * 60 * 1000);

  // PRODUCT.md §4.2: expired events never appear, whatever the window says.
  if (ends <= now) return false;
  return starts >= from && starts < to;
};

/** Filter a list of events by shade and time window. */
export const filterEvents = (events, { shade, filter }, now = new Date()) => {
  const win = windowFor(filter, now);
  return events.filter(
    (e) =>
      (!shade || shade === 'all' || e.shade === shade) && inWindow(e, win, now),
  );
};
