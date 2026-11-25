// First-visit intro (spec §16). The owner owns the art direction and copy; everything the intro
// says or shows lives in this file, so it can be swapped without touching the component.
//
// The current hero art is a film still the owner chose as a stand-in (NOTICED N75): it must be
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
    // Frame 1: "{lead} {word}." The word scrambles from one entry to the next; the switches get
    // faster (the stutter) and it settles on the last one.
    //   scramble = ms spent morphing into this word, hold = ms it then stays on screen
    lead: 'you look',
    words: [
      { text: 'lonely', scramble: 700, hold: 1100 },
      { text: 'lost', scramble: 460, hold: 650 },
      { text: 'lonely', scramble: 280, hold: 260 },
      { text: 'lost', scramble: 200, hold: 170 },
      { text: 'lonely', scramble: 170, hold: 130 },
      { text: 'lost', scramble: 420, hold: 1300 },
    ],
    // Frame 2: "{brand} {line}", with the tagline underneath (set it to '' to drop it).
    brand: 'Shades',
    line: 'can fix that.',
    tagline: 'Find the people in Delhi who love what you love.',
  },

  pick: {
    title: 'Pick your shade',
    subtitle: 'Music, film, books. Pick as many as you like.',
    // ids match the shade chips; `soon` options are shown faded and can't be picked.
    options: [
      { id: 'music', label: 'Music' },
      { id: 'film', label: 'Film' },
      { id: 'books', label: 'Books' },
      { id: 'other', label: 'Other', soon: true },
    ],
    continueLabel: 'Show me Delhi',
    skipLabel: 'Skip',
  },

  skipIntroLabel: 'Skip intro',
  dialogLabel: 'Welcome to Shades',

  // Milliseconds. With reduced motion there is no scramble or glitch: the words simply swap.
  timing: {
    lead: 650, // "you look" decoding in
    beforeWord: 250, // pause before the first word
    glitch: 750, // frame 1 tearing into frame 2
    secondLine: 2600, // frame 2 on screen before the shade picker
    outro: 600, // the overlay's fade into the globe
    reducedHold: 1400, // reduced motion: how long each of the two words stays
  },
};

export default introConfig;
