import { addDays, dayKey, istMidnight } from './time';

// The time scrubber works within one IST day (spec §7.4): 48 half-hour steps from midnight.
export const STEP_MS = 30 * 60 * 1000;

export const formatClock = (date) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .replace(/\s/g, '')
    .replace(':00', '')
    .toLowerCase();

const hourOf = (date) =>
  Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hour12: false,
    }).format(date),
  );

/** The instant for `step` on IST date `day`. */
export const scrubTime = (day, step) => new Date(istMidnight(day).getTime() + step * STEP_MS);

/** "Right now", "Tonight, 9pm", "Tomorrow, 6:30pm", "Saturday, 11am". */
export const scrubLabel = (time, day, now = new Date()) => {
  if (Math.abs(time.getTime() - now.getTime()) < 15 * 60 * 1000) return 'Right now';
  const today = dayKey(now);
  let lead;
  if (day === today) lead = hourOf(time) >= 17 ? 'Tonight' : 'Today';
  else if (day === addDays(today, 1)) lead = 'Tomorrow';
  else
    lead = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long' }).format(
      istMidnight(day),
    );
  return `${lead}, ${formatClock(time)}`;
};
