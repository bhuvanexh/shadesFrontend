export const GLOBE_TOKENS = {
  // ── Sphere ────────────────────────────────────────────────────────────────
  globeColor:         '#B0B6F9',   // periwinkle-300 (ocean / water)
  backgroundColor:    '#F4F5FF',   // periwinkle-50  (space background)

  // ── Atmosphere ────────────────────────────────────────────────────────────
  atmosphereColor:    '#959CD5',   // periwinkle-400
  atmosphereAltitude: 0.22,        // taller glow than default 0.15

  // ── Continents — flat base layer ──────────────────────────────────────────
  continentColor:       '#A8D5BA', // sage-300
  continentSideColor:   '#88BC9C', // sage-400
  continentStrokeColor: 'rgba(81, 90, 117, 0.2)',  // very subtle slate borders
  continentAltitude:    0.004,

  // ── Hex polygon texture overlay on continents ─────────────────────────────
  // Floats just above the flat polygon → creates a faceted "low-poly" look.
  hexColor:      'rgba(107, 163, 129, 0.5)', // sage-500 tinted, semi-transparent
  hexAltitude:   0.007,
  hexResolution: 3,    // H3 resolution 3 — large, clearly visible hexagons
  hexMargin:     0.22, // 22% gap between hexes — visible but not sparse

  // ── Cluster dots ──────────────────────────────────────────────────────────
  dotColor:        '#FF8B73',       // coral-400
  clusterDotScale: (count) => 0.35 + Math.log(count + 1) * 0.28,

  // ── HTML label pills ──────────────────────────────────────────────────────
  labelBackground: 'rgba(250, 248, 243, 0.90)', // cream-50 @ 90% — frosted glass
  labelTextColor:  '#2C3344',                   // slate-800
  labelBorder:     'rgba(149, 156, 213, 0.22)',

  // ── Country name labels (built-in 3D text layer) ─────────────────────────
  countryLabelColor: 'rgba(81, 90, 117, 0.52)',  // slate-600 @ 52%
  countryLabelSize:  0.65,
  countryLabelAlt:   0.015,

  // ── Shade accent colours — used in label pills ────────────────────────────
  shadeColors: {
    music:   '#959CD5',  // periwinkle-400
    cinema:  '#FF8B73',  // coral-400
    books:   '#88BC9C',  // sage-400
    hobbies: '#A8D5BA',  // sage-300
    mood:    '#FAB4A1',  // coral-300
    default: '#B0B6F9',  // periwinkle-300
  },
};
