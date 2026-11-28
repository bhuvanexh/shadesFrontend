// Mood line per lighting. The first-visit intro's copy lives in src/intro/introConfig.js.

export const COPY = {
  day: { mood: 'out and about' },
  night: { mood: 'after dark' },
};

/** Theme override (spec §15): pin the day or night lighting. Night is the default. */
export const THEME_DIAL = [
  { mode: 'day', emoji: '☀', label: 'Day lighting' },
  { mode: 'night', emoji: '☾', label: 'Night lighting' },
];

export default COPY;
