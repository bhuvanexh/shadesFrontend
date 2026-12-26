// Every line of Rewind's interface in one place (Phase 40), so the owner can rewrite the voice.
// The cards themselves are reviewed content from the database.

const copy = {
  brand: 'REWIND',
  title: 'rewind',
  tagline: 'Pick a year. It plays with sound.',
  range: (first, last) => `${first} – ${last}`,
  pickYear: 'Pick a year',
  play: 'Play',
  pause: 'Pause',
  close: 'Close Rewind',
  back: 'Back',
  soon: 'Coming soon',
  emptyAll: 'Rewind is being written. Check back soon.',
  slideOf: (n, total) => `Slide ${n} of ${total}`,
  storyHelp: 'Tap the right side for next, the left side for back, or use the arrow keys.',

  playYear: (y) => `Play ${y}`,
  yearIntroLead: 'press play on',
  yearIntroLine: (count) => `${count} moments that made the year.`,
  yearOutroLead: 'that was',
  nextYear: (y) => `On to ${y}`,
  prevYear: (y) => `Back to ${y}`,
  backToGlobe: 'Back to the globe',
  replay: 'Watch again',

  lifeCta: 'Your life in Rewind',
  lifeLine: 'Born when? We’ll rewind the years that made you.',
  bornLabel: 'Your birth year',
  bornHint: 'Stays on this phone. We never save it.',
  lifeGo: 'Rewind my life',
  lifeIntroLead: (born) => `born in ${born}?`,
  lifeIntroLine: 'Let’s rewind the years that made you.',
  lifeStop: (s) =>
    s.label === 'born'
      ? 'The year you arrived'
      : s.label === 'start'
        ? `You were ${s.age}`
        : s.label === 'now'
          ? `Now, ${s.age}`
          : `You turned ${s.age}`,
  lifeNothing: 'This year is still being written.',
  lifeOutroLead: 'that’s your rewind',
  lifeShare: 'Share my life in Rewind',
  anyYear: 'Rewind any year',

  pricesCta: 'What ₹100 used to buy',
  keptCta: (n) => `${n} kept for your room`,
  pricesIntroLead: 'remember when',
  pricesIntroLine: 'Everything cost less. Here’s how much less.',
  pricesThen: (y) => `in ${y}`,
  pricesNow: (y) => `in ${y}`,
  timesMore: (x) => `${x} more`,
  hundredLead: (y) => `₹100 in ${y}`,
  hundredLine: (v) => `feels like ${v} today, going by Delhi petrol.`,
  pricesSource: 'Sources reviewed by Shades. Values are yearly figures.',

  yearPrices: 'what things cost',
  priceLabels: {
    petrol_delhi: 'Petrol, Delhi (1 L)',
    momos_plate: 'Street momos, full plate',
    maggi_pack: 'Maggi Masala pack',
    usd_inr: 'One US dollar',
    gold_10g: 'Gold, 10 g',
  },

  addToShade: 'Add to shade',
  keepInCrate: 'Keep for my room',
  keptInCrate: 'Kept',
  putInRoom: (n) => `Put ${n === 1 ? 'what I kept' : `all ${n}`} in my room`,
  added: (shade) => `Added to your ${shade} shade`,
  already: 'Already in your shade',
  full: (shade) => `Your ${shade} list is full. Make room in the editor.`,
  needAccount: 'Sign in to add it to your shade',
  addFailed: 'Couldn’t add it. Try again.',
  share: 'Share',
  shared: 'Card saved. Share it anywhere.',
  shareFailed: 'Couldn’t get the card. Try again.',
  source: 'Source',
};

export default copy;
