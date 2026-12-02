import { dayKey } from './time';

// Date dividers in chat (Phase 21): a line with "Today", "Yesterday" or the date between messages
// from different IST days. Pure; unit-tested.

/** The IST day of a message → 'YYYY-MM-DD'. */
export const messageDay = (iso) => dayKey(new Date(iso));

/** True when message `i` of an oldest-first list is the first of its IST day. */
export const startsNewDay = (items, i, at = (m) => m.createdAt) =>
  i === 0 || messageDay(at(items[i])) !== messageDay(at(items[i - 1]));

const fmt = (opts) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...opts });

/** "Today", "Yesterday", "Mon, 30 Nov", or "Mon, 30 Nov 2026" for another year. */
export const chatDayLabel = (iso, now = new Date()) => {
  const day = messageDay(iso);
  const today = dayKey(now);
  if (day === today) return 'Today';
  if (day === dayKey(new Date(new Date(`${today}T12:00:00+05:30`).getTime() - 86_400_000)))
    return 'Yesterday';
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return fmt({
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(new Date(iso));
};
