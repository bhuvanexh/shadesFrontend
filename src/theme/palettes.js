// Two visual families: crisp Pop by day and one shared Neon language after dark.
const fog = (color, high, space, blend, stars) => ({
  color,
  'high-color': high,
  'space-color': space,
  'horizon-blend': blend,
  'star-intensity': stars,
});

export const POP = {
  dawn: {
    land: '#fff4ec',
    water: '#6aa8ff',
    park: '#a8e58a',
    road: '#3a2f4a',
    roadMinor: '#eadfd6',
    building: '#ffffff',
    border: '#9a8fb0',
    veil: '#fff1e6',
    veilOp: 0.62,
    ring: '#ff5a5f',
    fog: fog('#fff1e6', '#ffc0a8', '#ffe0d0', 0.08, 0),
    ui: '#ffffff',
    ink: '#1b1b1f',
    soft: '#6b6b78',
    pop: '#ff5a5f',
    popInk: '#fff',
    edge: '#1b1b1f',
    shadow: 'transparent',
  },
  day: {
    land: '#fafafa',
    water: '#2f7bff',
    park: '#7ed957',
    road: '#1b1b1f',
    roadMinor: '#dcdcdc',
    building: '#ffffff',
    border: '#8a8a99',
    veil: '#f2f2f2',
    veilOp: 0.62,
    ring: '#ff3d57',
    fog: fog('#ffffff', '#9cc8ff', '#dbeaff', 0.06, 0),
    ui: '#ffffff',
    ink: '#1b1b1f',
    soft: '#6b6b78',
    pop: '#ff3d57',
    popInk: '#fff',
    edge: '#1b1b1f',
    shadow: 'transparent',
  },
};

export const NEON = {
  dusk: {
    land: '#241235',
    water: '#150a26',
    park: '#2c1a40',
    road: '#ff9d3c',
    roadMinor: '#35204a',
    building: '#301c46',
    border: '#5a3a7a',
    veil: '#08040f',
    veilOp: 0.62,
    ring: '#ff9d3c',
    fog: fog('#40185a', '#ff5f8f', '#0c0518', 0.12, 0.4),
  },
  night: {
    land: '#0b0d1f',
    water: '#05060f',
    park: '#10142a',
    road: '#ff4fd8',
    roadMinor: '#1a1d3a',
    building: '#161a36',
    border: '#2a2f5a',
    veil: '#000000',
    veilOp: 0.65,
    ring: '#7df9ff',
    fog: fog('#12163a', '#2a0f4a', '#000005', 0.1, 1),
  },
};

export const NEON_UI = {
  ui: 'rgba(10,8,24,.76)',
  ink: '#f4ecff',
  soft: '#a79bc8',
  edge: 'transparent',
  shadow: 'transparent',
};
export const POP_FILL = {
  music: '#8b6bff',
  comedy: '#ff7a3d',
  film_art: '#ff4fa3',
  books: '#1fc7b0',
  food: '#ffcf1f',
  move: '#2fcf6a',
  tech: '#2fa8ff',
  walks: '#e0a060',
};
export const SHADE_GLOW = {
  music: '#b98cff',
  comedy: '#ff8a3d',
  film_art: '#ff4fd8',
  books: '#4ff0d8',
  food: '#ffe14f',
  move: '#5dff9e',
  tech: '#4fc8ff',
  walks: '#ffb86b',
};
export const isDark = (band) => band === 'dusk' || band === 'night';
export const PALETTES = { ...POP, ...NEON };
export const uiTokens = (band) =>
  isDark(band) ? { ...NEON_UI, pop: NEON[band].ring, popInk: '#0b0d1f' } : POP[band];

export default PALETTES;
