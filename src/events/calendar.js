// "Add to calendar" (Phase 11): one event as an .ics file. Pure; unit-tested. Times are written in
// UTC ("Z"), which every calendar app converts to the person's own zone.

const stamp = (d) =>
  new Date(d)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

/** RFC 5545 text: escape \ ; , and newlines; fold lines longer than 75 octets. */
const text = (s) =>
  String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

const fold = (line) => {
  const out = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join('\r\n');
};

/** → the .ics file content for one occurrence. */
export const icsFor = (event, { url = '', now = new Date() } = {}) => {
  const where = [event.venueName, event.address || event.area].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shades//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${text(event.id || event._id)}@shades`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(event.startsAt)}`,
    `DTEND:${stamp(event.endsAt || new Date(new Date(event.startsAt).getTime() + 2 * 3600e3))}`,
    `SUMMARY:${text(event.title)}`,
    where && `LOCATION:${text(where)}`,
    `DESCRIPTION:${text([event.description, url].filter(Boolean).join('\n\n'))}`,
    url && `URL:${text(url)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  return `${lines.map(fold).join('\r\n')}\r\n`;
};

/** A safe file name: "rooftop-jam.ics". */
export const icsName = (title) =>
  `${
    String(title || 'event')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'event'
  }.ics`;
