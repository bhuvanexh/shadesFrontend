// Mood lines per lighting. The first-visit intro's copy lives in src/intro/introConfig.js.

export const COPY = {
  dawn: { mood: "chai o'clock" },
  day: { mood: 'out and about' },
  dusk: { mood: 'lights coming on' },
  night: { mood: 'after dark' },
};

/** Theme override (spec §15): follow Delhi time, or pin the day or night lighting. */
export const THEME_DIAL = [
  { mode: 'auto', emoji: '◐', label: 'Follow Delhi time' },
  { mode: 'day', emoji: '☀', label: 'Day lighting' },
  { mode: 'night', emoji: '☾', label: 'Night lighting' },
];

export default COPY;
