// First-visit intro (spec §16). The owner owns the art direction and copy; everything the intro
// says or shows lives in this file, so it can be swapped without touching the component.
//
// The current hero art is a film still the owner chose as a stand-in (NOTICED N80): it must be
// replaced with art Shades has the rights to before launch.
const introConfig = {
  // Bump the version to show the intro again to everyone (e.g. after new art lands).
  storageKey: 'shades_intro_seen_v4',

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

  pick: {
    title: 'Pick your shade',
    // The word in the title that is the platform's name; it gets the neon highlight.
    highlight: 'shade',
    subtitle: 'Music, film, books. Pick as many as you like.',
    // ids match the shade chips; `soon` options are shown faded and can't be picked.
    options: [
      { id: 'music', label: 'Music' },
      { id: 'film', label: 'Film' },
      { id: 'books', label: 'Books' },
      { id: 'other', label: 'Other', soon: true },
    ],
    // Shown each time a shade is picked ({label} = the option's label).
    pickedToast: '{label}, interlinked!',
    continueLabel: 'Show me Delhi',
    skipLabel: 'Skip',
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
