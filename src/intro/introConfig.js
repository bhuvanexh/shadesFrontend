// First-visit intro (spec §16). The owner owns the art direction and copy; everything the intro
// says or shows lives in this file, so it can be swapped without touching the component.
//
// The current hero art is a film still the owner chose as a stand-in (NOTICED N80): it must be
// replaced with art Shades has the rights to before launch.
const introConfig = {
  // Bump the version to show the intro again to everyone (e.g. after new art lands).
  storageKey: 'shades_intro_seen_v5', // v5 (Phase 23): the shade pick became Events / People

  assets: {
    // Background art. Keep the intro's assets ≤ 300 kB in total (spec §16). The source file is
    // frontend/intro-src/; this is a WebP of it.
    hero: '/intro/hero.webp',
    // Which part of the art stays in view when the screen crops it (CSS object-position).
    // Phones show a narrow vertical slice, so aim it at the subject.
    focus: '54% 30%',
  },

  hero: {
    // Frame 1: one short line, "{lead} {accent}". `accent` is the punchline: shown in capitals, in
    // the display font, in neon.
    lead: 'you look lost',
    accent: 'cuh',
    // Frame 2: "{brand} {line}", with the tagline underneath (set it to '' to drop it).
    brand: 'Shades',
    line: 'can fix that.',
    tagline: 'Find the people in Delhi who love what you love.',
  },

  // The choice after the intro (Phase 23): where to start. Events is open to everyone; People needs
  // an account (a guest account is enough), so it opens the sign-in sheet with `peopleBanner`.
  choose: {
    skyLabel: '✦ Or look up — catch a shooting star',
    buildLabel: '⚡ Build your 3D room in 15s (no login)',
    title: 'where do u wanna start ?', // a no-break space keeps the ? with its word
    // A word of the title shown in neon ('' for none).
    highlight: 'start',
    options: [
      {
        id: 'events',
        label: 'Events',
        // A small katakana tag on the card, in the intro's neon-noir style.
        kana: 'イベント',
        note: 'no login needed, until you wanna join one',
      },
      {
        id: 'people',
        label: 'People',
        kana: 'ピープル',
        // A line that glows in and out on the card (Phase 36; '' for none).
        callout: 'take part in the census',
        note: 'pro tip: you can use a guest account',
      },
      {
        // Phase 40: shown only once Rewind has approved years (MapShell passes `available`).
        id: 'rewind',
        label: 'Rewind',
        kana: 'リワインド',
        note: 'india, 1995 to now. no login, just nostalgia',
        requires: 'rewind',
      },
    ],
    skipLabel: 'Skip',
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
    secondLine: 2100, // frame 2 on screen before the shade picker
    outro: 500, // the overlay's fade into the globe
    reducedHold: 1200, // reduced motion: how long each frame stays
    toast: 1300, // the "{label}, interlinked!" toast
  },
};

export default introConfig;
