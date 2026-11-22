// Mood + intro lines per theme. Mood lines are fixed by PRODUCT.md §2.4;
// intro lines come from the prototype.

export const COPY = {
  dawn: { mood: "chai o'clock", intro: 'Morning, Delhi.' },
  day: { mood: 'out and about', intro: "Delhi's up to something." },
  dusk: { mood: 'lights coming on', intro: 'Plans tonight?' },
  night: { mood: 'after dark', intro: "Delhi's still awake." },
};

/** Theme override (spec §15): follow Delhi time, or pin the day or night lighting. */
export const THEME_DIAL = [
  { mode: 'auto', emoji: '◐', label: 'Follow Delhi time' },
  { mode: 'day', emoji: '☀', label: 'Day lighting' },
  { mode: 'night', emoji: '☾', label: 'Night lighting' },
];

export default COPY;
