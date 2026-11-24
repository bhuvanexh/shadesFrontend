// First-visit intro (spec §16). PLACEHOLDER art direction and copy: the owner owns the final
// version. Everything the intro says or shows lives in this file, so it can be swapped without
// touching the component. Art must be original (no film stills, footage or logos).
const introConfig = {
  // Bump the version to show the intro again to everyone (e.g. after new art lands).
  storageKey: 'shades_intro_seen_v3',

  assets: {
    // Background art behind the hero lines. Keep the intro's assets ≤ 300 kB in total (spec §16).
    hero: '/intro/hero-placeholder.svg',
    heroAlt: '',
  },

  hero: {
    // The first line glitches into the second.
    first: 'you look lonely.',
    second: 'Shades',
    tagline: 'Find the people in Delhi who love what you love.',
  },

  pick: {
    title: 'Pick your shade',
    subtitle: 'Music, film, books. Pick as many as you like.',
    // ids match the shade chips; `soon` options are shown but can't be picked.
    options: [
      { id: 'music', label: 'Music' },
      { id: 'film', label: 'Film' },
      { id: 'books', label: 'Books' },
      { id: 'other', label: 'Other', soon: true, soonLabel: 'soon' },
    ],
    continueLabel: 'Show me Delhi',
    skipLabel: 'Skip',
  },

  skipIntroLabel: 'Skip intro',
  dialogLabel: 'Welcome to Shades',

  // Milliseconds. With reduced motion the glitch is replaced by a plain fade.
  timing: {
    firstLine: 1400, // "you look lonely." on screen before the glitch
    glitch: 700,
    secondLine: 1600, // the Shades line before the shade picker appears
    outro: 500, // the overlay's fade into the globe
  },
};

export default introConfig;
