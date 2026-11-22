// Lighting bands (spec §15): FIXED IST hours, deliberately not real sunrise/sunset. They change
// the lighting of the one Delhi noir palette, never its identity.

export const THEMES = ['dawn', 'day', 'dusk', 'night'];

// Override (spec §15): follow Delhi time, or pin day or night lighting.
export const THEME_MODES = ['auto', 'day', 'night'];

/** IST hour (0–23) → theme id. */
export const bandFor = (hour) => {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night'; // 20:00–04:59
};

/**
 * Current time in Delhi, regardless of the viewer's own timezone.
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

/** Resolve a mode ('auto' or a theme id) to a concrete theme. */
export const resolveTheme = (mode, now = new Date()) =>
  mode === 'day' || mode === 'night' ? mode : bandFor(ist(now).hour);
