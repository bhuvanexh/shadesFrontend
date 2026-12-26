// First-visit intro (spec §16). The owner owns the art direction and copy; everything the intro
// says or shows lives in this file, so it can be swapped without touching the component.
const introConfig = {
  // Bump the version to show the intro again to everyone (e.g. after new art lands).
  storageKey: 'shades_intro_seen_v7', // v7 (Phase 56): the neon billboard is back, three ways in

  assets: {
    // The owner's still, cut in two so the man stands in front of the billboard (intro-src/layers.py
    // makes both). It is a film frame: replace it before launch, or get the rights (NOTICED N80).
    // Keep the intro's assets ≤ 300 kB (spec §16).
    billboard: '/intro/billboard.webp',
    watcher: '/intro/watcher.webp',
  },

  hero: {
    // Frame 1: one short line, "{lead} {accent}". `accent` is the punchline: in capitals, in neon.
    lead: 'you look lost',
    accent: 'cuh',
    // Frame 2: "{brand} {line}", with the tagline underneath (set it to '' to drop it).
    brand: 'Shades',
    line: 'can fix that.',
    tagline: 'Find the people in Delhi who love what you love.',
  },

  // The choice after the intro (Phase 56): three signs, one for each thing Shades is. Everything but
  // People works without an account. Rewind, the stars and the rest are under More on the map.
  choose: {
    title: 'where do u wanna start ?', // a no-break space keeps the ? with its word
    // A word of the title that stands out ('' for none).
    highlight: 'start',
    // `kana` is the small street sign beside each label.
    options: [
      { id: 'events', label: 'Events', kana: 'イベント', note: 'what’s on in delhi, on one map' },
      { id: 'people', label: 'People', kana: 'ピープル', note: 'who loves what you love' },
      {
        id: 'build',
        label: 'Your room',
        kana: 'ルーム',
        note: 'three favourites in, a room comes out',
      },
    ],
    skipLabel: 'just show me the map',
  },

  // The sign-in sheet's banner when someone tries to open People without an account.
  peopleBanner: {
    title: 'find your people',
    subtitle:
      'Find out who in Delhi shares your shades. Join with Google, or just hop in as a guest.',
  },

  skipIntroLabel: 'Skip intro',
  dialogLabel: 'Welcome to Shades',

  // Milliseconds. With reduced motion there is no scramble or glitch: the line simply appears.
  timing: {
    decode: 600, // frame 1 decoding in
    hold: 1100, // frame 1 readable before the glitch
    glitch: 500, // frame 1 tearing into frame 2
    brand: 450, // SHADES decoding in
    secondLine: 2100, // frame 2 on screen before the choice
    outro: 620, // through the billboard and into the globe
    reducedHold: 1200, // reduced motion: how long each frame stays
    toast: 1300, // the "{label}, interlinked!" toast
  },
};

export default introConfig;
