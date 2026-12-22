// Phase 50: Pop-culture room skins (pure CSS custom-property palettes + window overlays, 0 extra
// 3D geometry) and corkboard sticky-note swatches.

export const ROOM_SKIN_LIST = Object.freeze([
  {
    id: 'noir',
    label: 'Delhi Noir',
    era: 'DEFAULT',
    tagline: 'Midnight violet & warm tungsten',
    swatch: '#ff4f96',
  },
  {
    id: 'chungking',
    label: 'Chungking ’94',
    era: 'WONG KAR-WAI',
    tagline: 'Emerald neon, crimson bleed & window blinds',
    swatch: '#00e5a3',
  },
  {
    id: 'barsati',
    label: 'Barsati ’98',
    era: 'OLD DELHI ROOFTOP',
    tagline: 'Terrazzo warmth & monsoon rain on the glass',
    swatch: '#ffb547',
  },
  {
    id: 'orkut',
    label: 'Cyber-Night ’08',
    era: 'WINAMP & CRT',
    tagline: 'Cobalt dark, electric cyan & Winamp glow',
    swatch: '#3de8ff',
  },
  {
    id: 'smog2049',
    label: 'Smog Noir 2049',
    era: 'BLADE RUNNER NCR',
    tagline: 'Amber sodium haze & holographic rims',
    swatch: '#ff7a2f',
  },
]);

export const ROOM_SKIN_IDS = Object.freeze(ROOM_SKIN_LIST.map((s) => s.id));

export const nextSkinId = (current) => {
  const idx = ROOM_SKIN_IDS.indexOf(current);
  return ROOM_SKIN_IDS[(idx + 1) % ROOM_SKIN_IDS.length];
};

export const skinMeta = (id) => ROOM_SKIN_LIST.find((s) => s.id === id) || ROOM_SKIN_LIST[0];

export const NOTE_SWATCHES = Object.freeze([
  { id: 'yellow', label: ' Canary', bg: '#fff28c', ink: '#1f1a09' },
  { id: 'pink', label: 'Hot Pink', bg: '#ff9fd1', ink: '#260818' },
  { id: 'cyan', label: 'Electric Ice', bg: '#97f2ff', ink: '#062028' },
  { id: 'lime', label: 'Acid Lime', bg: '#c8ff87', ink: '#122205' },
]);
