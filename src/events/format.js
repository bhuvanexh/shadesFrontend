// Shared wording for events (card, panel, lists). Pure; all times in IST.

/** "Tonight, 9 PM" / "Tomorrow, 6:15 AM" / "Saturday, 10 AM" / "Sat 12 Dec, 7 PM" — all IST. */
export const whenLabel = (startsAt, now = new Date()) => {
  const start = new Date(startsAt);

  const dayKey = (d) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);

  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(start)
    .toUpperCase();

  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getTime() + 864e5));
  const key = dayKey(start);

  if (key === today) {
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hour12: false,
      }).format(start),
    );
    return `${hour >= 17 || hour < 5 ? 'Tonight' : 'Today'}, ${time}`;
  }
  if (key === tomorrow) return `Tomorrow, ${time}`;

  // Within the coming week the weekday is enough; further out, add the date.
  if (start - now < 6 * 864e5) {
    const weekday = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
    }).format(start);
    return `${weekday}, ${time}`;
  }
  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(start);
  return `${date}, ${time}`;
};

export const priceLabel = (kind, amount) => {
  if (kind === 'free') return 'Free';
  if (kind === 'paid') return amount > 0 ? `₹${Number(amount).toLocaleString('en-IN')}` : 'Paid';
  return null;
};

/** "11:45am" (for "Live now · since 11:45am"). */
export const clockLabel = (value) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date(value))
    .toLowerCase()
    .replace(/\s/g, '')
    .replace(':00', '');

/** Is it on at `now`? */
export const isLiveAt = (event, now = new Date()) =>
  Boolean(event) &&
  new Date(event.startsAt) <= now &&
  new Date(event.endsAt || event.startsAt) > now;

/** The venue line without repeating the area ("Demo Social Space · Hauz Khas" already ends with it). */
export const venueLine = (event) =>
  event
    ? [event.venueName, event.area && !event.venueName?.includes(event.area) ? event.area : '']
        .filter(Boolean)
        .join(' · ')
    : '';
