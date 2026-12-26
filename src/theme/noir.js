// Delhi noir (spec §15): ONE dark-leaning palette family, two lightings — Night (the default, the
// deep dark palette) and Day (the same family, a little lighter, never white). This file is the
// single source for UI tokens (CSS custom properties), the map palettes and the contrast test.

export const LIGHTINGS = ['day', 'night'];

// Accents are the same in every lighting (spec §15).
export const ACCENTS = {
  people: '#3de8ff', // holo cyan
  events: '#ffb547', // sodium amber
  live: '#ff4f96', // neon pink: live, highlights, your own dot
};

const fog = (color, high, space, blend, stars) => ({
  color,
  'high-color': high,
  'space-color': space,
  'horizon-blend': blend,
  'star-intensity': stars,
});

/** Map paint per lighting. Keys are addressed by map/style/paint.js. */
export const MAP_PALETTES = {
  day: {
    land: '#2a2520',
    water: '#24323b',
    park: '#2b3026',
    road: '#5e5144',
    roadMinor: '#3a332b',
    roadGlow: ACCENTS.events,
    roadGlowOpacity: 0,
    building: '#352f29',
    border: '#5a5045',
    veil: '#120f0c',
    veilOp: 0.62,
    ring: ACCENTS.events,
    label: '#ece2d4',
    labelHalo: '#2a2520',
    place: '#efca8c',
    fog: fog('#8a7353', '#c9a46b', '#2a221a', 0.12, 0),
  },
  night: {
    // Violet dark, streets lit pink from below, a magenta haze where the city meets the sky (Phase 56):
    // the same night as the opening and the rooms.
    land: '#0e0819',
    water: '#1b1f5c',
    park: '#130f26',
    road: '#7a4a9e',
    roadMinor: '#3b2558',
    roadGlow: ACCENTS.live,
    roadGlowOpacity: 0.2,
    building: '#33215a',
    border: '#46336b',
    veil: '#06030c',
    veilOp: 0.68,
    ring: '#ff7ab5',
    label: '#dccff0',
    labelHalo: '#0e0819',
    place: '#d9c9f2',
    fog: fog('#4a1c57', '#7a2a6c', '#07030f', 0.1, 0.75),
  },
};

/** UI surfaces and text per lighting. Day is a little lighter, never white (spec §15). */
export const UI_TOKENS = {
  day: {
    page: '#16130f',
    surface: '#211c17',
    surfaceAlt: '#2c2620',
    surfaceAlt2: '#38302a',
    input: '#1b1712',
    border: '#4b4238',
    text: '#f6efe5',
    text2: '#ddd3c5',
    muted: '#b5aa9b',
    muted2: '#a59a8b',
    accent: ACCENTS.live,
    accentText: '#ff8ab9',
    accentInk: '#1a0710',
    accentSoft: '#3d2531',
  },
  night: {
    page: '#0a0612',
    surface: '#150f1f',
    surfaceAlt: '#1f172d',
    surfaceAlt2: '#2b2140',
    input: '#100a19',
    border: '#3a2f50',
    text: '#f3eefc',
    text2: '#d8cfe6',
    muted: '#ada1c4',
    muted2: '#9d91b5',
    accent: ACCENTS.live,
    accentText: '#ff8ab9',
    accentInk: '#1a0710',
    accentSoft: '#2b1a2a',
  },
};

const hexToRgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const triplet = (hex) => hexToRgb(hex).join(' ');

/**
 * Every CSS custom property for one lighting. The provider writes these on <html>.
 * Includes the names older components read (--ui, --ink, --app-*) and RGB triplets the Tailwind
 * palette is mapped to (tailwind.config.js), so every page follows the theme.
 */
export const cssVariables = (lighting) => {
  const t = UI_TOKENS[lighting];
  const m = MAP_PALETTES[lighting];
  return {
    // Semantic tokens
    'noir-page': t.page,
    'noir-surface': t.surface,
    'noir-surface-alt': t.surfaceAlt,
    'noir-border': t.border,
    'noir-text': t.text,
    'noir-muted': t.muted,
    'noir-people': ACCENTS.people,
    'noir-events': ACCENTS.events,
    'noir-live': ACCENTS.live,
    'noir-glass': `color-mix(in srgb, ${t.surface} 93%, transparent)`,
    'noir-land': m.land,
    'noir-place': m.place,
    // Names read by existing component CSS (tokens.css, global.css)
    ui: `color-mix(in srgb, ${t.surface} 86%, transparent)`,
    ink: t.text,
    soft: t.muted,
    pop: t.accent,
    'pop-ink': t.accentInk,
    edge: t.border,
    shadow: 'transparent',
    landish: m.land,
    'app-page': t.page,
    'app-surface': t.surface,
    'app-surface-alt': t.surfaceAlt,
    'app-input': t.input,
    'app-text': t.text,
    'app-muted': t.muted,
    'app-border': t.border,
    'app-pop': t.accent,
    'app-pop-ink': t.accentInk,
    'app-accent-soft': t.accentSoft,
    'app-shadow': '0 12px 40px rgba(0, 0, 0, 0.45)',
    'app-topbar': `color-mix(in srgb, ${t.surface} 92%, transparent)`,
    // Tailwind palette → theme (RGB triplets so opacity modifiers like /40 still work)
    'tw-slate-800': triplet(t.text),
    'tw-slate-700': triplet(t.text),
    'tw-slate-600': triplet(t.text2),
    'tw-slate-500': triplet(t.muted),
    'tw-slate-400': triplet(t.muted2),
    'tw-cream-50': triplet(t.page),
    'tw-cream-100': triplet(t.surfaceAlt),
    'tw-cream-200': triplet(t.surfaceAlt2),
    'tw-surface': triplet(t.surface),
    'tw-accent-soft': triplet(t.accentSoft),
    'tw-accent': triplet(t.accent),
    'tw-accent-text': triplet(t.accentText),
  };
};

/** WCAG 2.1 relative luminance and contrast ratio. */
const channel = (c) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
export const luminance = (hex) => {
  const [r, g, b] = hexToRgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
