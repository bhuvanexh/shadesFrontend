// Mood + intro lines per theme. Mood lines are fixed by PRODUCT.md §2.4;
// intro lines come from the prototype.

export const COPY = {
  dawn: { mood: "chai o'clock", intro: 'Morning, Delhi.' },
  day: { mood: 'out and about', intro: "Delhi's up to something." },
  dusk: { mood: 'lights coming on', intro: 'Plans tonight?' },
  night: { mood: 'after dark', intro: "Delhi's still awake." },
};

/** Labels for the theme dial. 'auto' follows Delhi time. */
export const THEME_DIAL = [
  { mode: 'auto', emoji: '✨', label: 'Follow Delhi time' },
  { mode: 'dawn', emoji: '🌅', label: 'Morning' },
  { mode: 'day', emoji: '☀️', label: 'Day' },
  { mode: 'dusk', emoji: '🌆', label: 'Evening' },
  { mode: 'night', emoji: '🌙', label: 'Night' },
];

export default COPY;
