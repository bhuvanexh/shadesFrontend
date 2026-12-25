// First-visit intro (spec §16). The owner owns the art direction and copy; everything the intro
// says or shows lives in this file, so it can be swapped without touching the component.
const introConfig = {
  // Bump the version to show the intro again to everyone (e.g. after new art lands).
  storageKey: 'shades_intro_seen_v6', // v6 (Phase 55): our own art, and "Make your room" first

  assets: {
    // Our own drawing of a Delhi rooftop at dusk (intro-src/delhi.mjs draws it). The metro, the
    // cat's tail and the phone's glow move inside the file, and stand still with reduced motion.
    hero: '/intro/delhi.svg',
    // A sample room, from our own room engine. Keep the intro's assets ≤ 300 kB (spec §16).
    room: '/intro/room.webp',
  },

  hero: {
    // Frame 1: one short line, "{lead} {accent}". `accent` is the punchline: big and in capitals.
    lead: 'you look lost',
    accent: 'cuh',
    // Frame 2: "{brand} {line}", with the tagline underneath (set it to '' to drop it).
    brand: 'Shades',
    line: 'can fix that.',
    tagline: 'Find the people in Delhi who love what you love.',
  },

  // The choice after the intro: one big thing to do, two more, and small links to the rest
  // (Phase 55). Everything but People works without an account.
  choose: {
    title: 'where do u wanna start ?', // a no-break space keeps the ? with its word
    // A word of the title that stands out ('' for none).
    highlight: 'start',
    main: {
      id: 'build',
      label: 'Make your room',
      note: 'Pick a film, a song and a book. Your taste becomes a room. No login.',
    },
    cards: [
      { id: 'chaar', label: 'Today’s Chaar', note: '16 tiles, 4 hidden groups' },
      { id: 'events', label: 'What’s on', note: 'Plans around Delhi, on a map' },
    ],
    links: [
      { id: 'people', label: 'Find my people' },
      // Shown only once Rewind has approved years (MapShell passes `available`).
      { id: 'rewind', label: 'Rewind India', requires: 'rewind' },
      { id: 'sky', label: 'Catch a star' },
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
    secondLine: 2100, // frame 2 on screen before the choice
    outro: 500, // the overlay's fade into the globe
    reducedHold: 1200, // reduced motion: how long each frame stays
    toast: 1300, // the "{label}, interlinked!" toast
  },
};

export default introConfig;
