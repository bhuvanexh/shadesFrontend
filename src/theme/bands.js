// Theme override (spec §15): pin the Day or Night lighting of the one Delhi noir palette. Night is
// the default. There is no time-of-day auto-follow: the lighting is a plain user choice.

export const THEME_MODES = ['day', 'night'];
export const DEFAULT_THEME_MODE = 'night';

/**
 * Current time in Delhi, regardless of the viewer's own timezone, for the clock display only
 * (spec §15's lighting no longer follows it).
 *
 * Intl with an explicit timeZone is the only reliable way to do this without a
 * date library — reading local hours and applying an offset breaks for anyone
 * outside IST, and hardcoding +5:30 breaks if the host clock is wrong.
 */
export const ist = (now = new Date()) => {
  const hour =
    Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hour12: false,
      }).format(now),
    ) % 24;

  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(now);

  const part = (type) => parts.find((p) => p.type === type)?.value || '';

  return {
    hour,
    hm: `${part('hour')}:${part('minute')}`,
    ap: part('dayPeriod').toLowerCase(),
  };
};
