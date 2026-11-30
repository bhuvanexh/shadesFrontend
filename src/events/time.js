// Event dates in India time (spec §7.4). Mirrors backend/src/services/events/time.js: India has one
// fixed offset (UTC+5:30), so day arithmetic on it is exact. A "day key" is 'YYYY-MM-DD' in IST.

export const IST_OFFSET_MS = 330 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const WINDOWS = ['upcoming', 'today', 'tomorrow', 'weekend', 'week'];
// "All upcoming" (the map's default, Phase 13h) reaches this many days ahead, like the server's.
const UPCOMING_DAYS = 90;
// The time scrubber offers a day picker; for "All upcoming" it covers the first two weeks.
const UPCOMING_PICKER_DAYS = 14;
export const WINDOW_LABELS = {
  upcoming: 'All upcoming',
  today: 'Today',
  tomorrow: 'Tomorrow',
  weekend: 'This weekend',
  week: 'Next 7 days',
};
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ms = (v) => (v instanceof Date ? v.getTime() : new Date(v).getTime());

export const dayKey = (v) => new Date(ms(v) + IST_OFFSET_MS).toISOString().slice(0, 10);

export const istMidnight = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS);
};

export const addDays = (key, n) =>
  new Date(istMidnight(key).getTime() + n * DAY_MS + IST_OFFSET_MS).toISOString().slice(0, 10);

export const weekdayOf = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

/** { from, to, days } for a named window; "This weekend" on a Sunday is just today. */
export const windowFor = (name, now = new Date()) => {
  const today = dayKey(now);
  let start = today;
  let length = 1;
  if (name === 'tomorrow') start = addDays(today, 1);
  else if (name === 'weekend') {
    const wd = weekdayOf(today);
    if (wd === 6) length = 2;
    else if (wd !== 0) {
      start = addDays(today, 6 - wd);
      length = 2;
    }
  } else if (name === 'week') length = 7;
  else if (name === 'upcoming') length = UPCOMING_DAYS;
  const shown = name === 'upcoming' ? UPCOMING_PICKER_DAYS : length;
  const days = Array.from({ length: shown }, (_, i) => addDays(start, i));
  return { from: istMidnight(start), to: istMidnight(addDays(start, length)), days };
};

/** "Sat 28 Nov" for a day key. */
export const dayLabel = (key) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(istMidnight(key));

/** "Every Tue · Sat", "Every day", "Weekdays", optionally "until 19 Dec". */
export const recurrenceLabel = (recurrence) => {
  const days = [...(recurrence?.weekdays || [])].sort((a, b) => a - b);
  if (!days.length) return '';
  let what;
  if (days.length === 7) what = 'Every day';
  else if (days.join() === '1,2,3,4,5') what = 'Weekdays';
  else if (days.join() === '0,6') what = 'Weekends';
  else what = `Every ${days.map((d) => WEEKDAYS[d]).join(' · ')}`;
  if (!recurrence.until) return what;
  const until = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  }).format(istMidnight(recurrence.until));
  return `${what}, until ${until}`;
};

/** IST wall time → instant. ('2026-11-28', '21:30') → Date */
export const istDateTime = (key, hhmm) => {
  const [h, m] = String(hhmm || '00:00')
    .split(':')
    .map(Number);
  return new Date(istMidnight(key).getTime() + (h * 60 + m) * 60_000);
};

/** Instant → { date: 'YYYY-MM-DD', time: 'HH:MM' } in IST (for date and time inputs). */
export const toIstParts = (v) => {
  const iso = new Date(ms(v) + IST_OFFSET_MS).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
};

/** IST date + start/end times → instants; an end before the start means past midnight. */
export const timesFrom = (date, start, end) => {
  const startsAt = istDateTime(date, start);
  let endsAt = istDateTime(date, end);
  if (endsAt <= startsAt) endsAt = istDateTime(addDays(date, 1), end);
  return { startsAt, endsAt };
};
