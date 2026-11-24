// Delhi noir (spec §15): ONE dark-leaning palette family. Delhi time changes the lighting, never
// the identity. This file is the single source for UI tokens (CSS custom properties), the map
// palettes and the contrast test.

export const LIGHTINGS = ['dawn', 'day', 'dusk', 'night'];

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
  dawn: {
    land: '#231d20',
    water: '#1f2a36',
    park: '#232923',
    road: '#5c4c44',
    roadMinor: '#332a2a',
    roadGlow: ACCENTS.events,
    roadGlowOpacity: 0.12,
    building: '#2d2528',
    border: '#54454a',
    veil: '#0d0a0c',
    veilOp: 0.66,
    ring: ACCENTS.events,
    label: '#e8d6c8',
    labelHalo: '#231d20',
    place: '#f3c793',
    fog: fog('#c48f6a', '#f0c48c', '#1d1519', 0.1, 0.1),
  },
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
  dusk: {
    land: '#1a1220',
    water: '#1d1a33',
    park: '#1c1a22',
    road: '#6a4560',
    roadMinor: '#2a1f2e',
    roadGlow: ACCENTS.live,
    roadGlowOpacity: 0.28,
    building: '#241a2a',
    border: '#4a3550',
    veil: '#07040a',
    veilOp: 0.7,
    ring: ACCENTS.live,
    label: '#f0d9e4',
    labelHalo: '#1a1220',
    place: '#f6c49a',
    fog: fog('#3b1b3d', '#ff7a52', '#0d0612', 0.14, 0.25),
  },
  night: {
    land: '#0b0f17',
    water: '#0f1d2b',
    park: '#0e1a17',
    road: '#34425a',
    roadMinor: '#182030',
    roadGlow: ACCENTS.people,
    roadGlowOpacity: 0.22,
    building: '#131a26',
    border: '#2c3548',
    veil: '#030407',
    veilOp: 0.72,
    ring: ACCENTS.people,
    label: '#c9d6e8',
    labelHalo: '#0b0f17',
    place: '#e8ca91',
    fog: fog('#0b1020', '#141b3a', '#010208', 0.08, 0.8),
  },
};

/** UI surfaces and text per lighting. Day is a little lighter, never white (spec §15). */
export const UI_TOKENS = {
  dawn: {
    page: '#141015',
    surface: '#1e181d',
    surfaceAlt: '#2a2129',
    surfaceAlt2: '#352a33',
    input: '#18131a',
    border: '#4a3c46',
    text: '#f7ede6',
    text2: '#dccfc6',
    muted: '#b3a49f',
    muted2: '#a3948f',
    accent: ACCENTS.live,
    accentText: '#ff8ab9',
    accentInk: '#1a0710',
    accentSoft: '#3a2030',
  },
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
  dusk: {
    page: '#110b14',
    surface: '#1b1221',
    surfaceAlt: '#261a2d',
    surfaceAlt2: '#32233a',
    input: '#150e19',
    border: '#463350',
    text: '#f7ecf0',
    text2: '#dccbd5',
    muted: '#b39fae',
    muted2: '#a3909e',
    accent: ACCENTS.live,
    accentText: '#ff8ab9',
    accentInk: '#1a0710',
    accentSoft: '#3a1d33',
  },
  night: {
    page: '#07090e',
    surface: '#10141c',
    surfaceAlt: '#181d28',
    surfaceAlt2: '#222837',
    input: '#0c0f16',
    border: '#2f3749',
    text: '#eef1f6',
    text2: '#cdd4df',
    muted: '#9ea7b6',
    muted2: '#8f98a8',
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
