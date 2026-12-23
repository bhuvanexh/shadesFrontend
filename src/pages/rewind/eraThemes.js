// Phase 53: Era-specific pop-culture profiles, soundtracks, solo memory-guess hooks, "This or That"
// splits, and playable-year navigation helpers (zero dead "Coming soon" traps).

export const ERA_PROFILES = Object.freeze({
  1998: {
    year: 1998,
    eraKey: '1998',
    badge: 'CHANNEL [V] & VHS TAPE',
    headline: 'Train roofs, Sharjah sandstorms & friendship bands',
    accent: '#ff4f96',
    bg: '#1c0714',
    anthem: { title: 'Chaiyya Chaiyya', subtitle: 'Sukhwinder Singh' },
    duel: {
      kicker: '1998 THIS OR THAT',
      prompt: 'Two films rewrote Bollywood in 1998. Pick your side:',
      a: { id: 'kkhh', title: 'Kuch Kuch Hota Hai', sub: 'Friendship bands & summer camp' },
      b: { id: 'satya', title: 'Satya', sub: 'Monsoon grit & Bhiku Mhatre' },
    },
    guess: {
      kicker: '1998 DELHI STREET CHECK',
      question: 'What did 1 litre of petrol cost in Delhi in July 1998?',
      options: [
        { label: '₹14', value: 14 },
        { label: '₹24', value: 24, correct: true },
        { label: '₹39', value: 39 },
      ],
      answer: '₹23.94',
      punchline: 'You could fill an entire Santro tank under ₹850 — and a plate of momos was ₹10.',
    },
  },
  2008: {
    year: 2008,
    eraKey: '2008',
    badge: 'ORKUT, 9XM & FIRST IPL',
    headline: 'Bluetooth MP3s, McCullum 158* & ₹10 night SMS packs',
    accent: '#3de8ff',
    bg: '#071826',
    anthem: { title: 'Kabhi Kabhi Aditi', subtitle: 'Rashid Ali' },
    duel: {
      kicker: '2008 LATE-NIGHT RITUAL',
      prompt: '11:30 PM in 2008 — where were you?',
      a: { id: 'orkut', title: 'Orkut Testimonials', sub: 'Guarding your crush/cool star bars' },
      b: { id: 'sms', title: '₹10 Night SMS Pack', sub: 'T9 speed-typing on a Nokia keypad' },
    },
    guess: {
      kicker: '2008 STREET INFLATION',
      question: 'What did a full plate of steamed street momos cost in Delhi in 2008?',
      options: [
        { label: '₹10', value: 10 },
        { label: '₹20', value: 20, correct: true },
        { label: '₹50', value: 50 },
      ],
      answer: '₹20',
      punchline: '₹20 got you 8–10 momos with nuclear red chutney — and Maggi was still ₹10.',
    },
  },
  2016: {
    year: 2016,
    eraKey: '2016',
    badge: 'FREE JIO 4G & KOHLI 973',
    headline: '4 GB/day free data, Channa Mereya & pink ₹2,000 notes',
    accent: '#ffb547',
    bg: '#1f1206',
    anthem: { title: 'Channa Mereya', subtitle: 'Arijit Singh' },
    duel: {
      kicker: '2016 QUEUE SIMULATOR',
      prompt: '2016 made all of India stand in two legendary queues. Which one broke you?',
      a: { id: 'jio', title: 'Free Jio 4G SIM Queue', sub: 'Aadhaar thumbprint for 4 GB/day' },
      b: { id: 'atm', title: 'Pink ₹2,000 ATM Queue', sub: 'Zero change at any shop till January' },
    },
    guess: {
      kicker: 'PRE-JIO MEMORY TEST',
      question: 'Right before Jio arrived in 2016, roughly what did 1 GB of 3G/4G data cost?',
      options: [
        { label: '₹49', value: 49 },
        { label: '₹250', value: 250, correct: true },
        { label: '₹650', value: 650 },
      ],
      answer: '~₹250 / GB',
      punchline:
        'We rationing-toggled mobile data off after every WhatsApp text — until September 2016.',
    },
  },
  2020: {
    year: 2020,
    eraKey: '2020',
    badge: 'SCAM 1992 & 2 AM LUDO',
    headline: 'Risk hai toh ishq hai, DD Ramayan & 169 silent Metro days',
    accent: '#a6ff4d',
    bg: '#0b1a10',
    anthem: { title: 'Dil Bechara', subtitle: 'A. R. Rahman' },
    duel: {
      kicker: '2020 LOCKDOWN 1:30 AM',
      prompt: 'Midnight during lockdown — pick your arena:',
      a: {
        id: 'ludo',
        title: 'Ludo King Betrayals',
        sub: 'Cutting your cousin’s token at home stretch',
      },
      b: {
        id: 'amongus',
        title: 'Among Us on Discord',
        sub: 'Swearing you were doing wires in Electrical',
      },
    },
    guess: {
      kicker: '2020 DELHI METRO CHECK',
      question: 'How many straight days was the Delhi Metro completely shut in 2020?',
      options: [
        { label: '21 days', value: 21 },
        { label: '84 days', value: 84 },
        { label: '169 days', value: 169, correct: true },
      ],
      answer: '169 days',
      punchline:
        'Trains stopped on 22 March and didn’t roll again until the Yellow Line opened on 7 September.',
    },
  },
});

export const eraProfileFor = (year) =>
  ERA_PROFILES[year] || {
    year,
    eraKey: year < 2003 ? '1998' : year < 2013 ? '2008' : year < 2019 ? '2016' : '2020',
    badge: `INDIA · ${year}`,
    headline: 'The films, anthems and moments that defined the year',
    accent: '#ff4f96',
    bg: '#12081a',
    anthem: null,
    duel: null,
    guess: null,
  };

/**
 * Pick a warm golden nostalgia default year from approved `ready` years (`[{ year, count }]`),
 * avoiding defaulting first-time visitors straight onto 2020 lockdown if 2008/2016/1998 are ready.
 */
export const defaultPlayableYear = (ready = [], fallback = 2008) => {
  const set = new Set(ready.filter((y) => y.count > 0).map((y) => y.year));
  for (const preferred of [2008, 2016, 1998]) {
    if (set.has(preferred)) return preferred;
  }
  const list = [...set].sort((a, b) => a - b);
  return list[list.length - 1] ?? fallback;
};

/**
 * Step strictly across playable approved years (`dir`: -1 or +1). Returns `null` at either end,
 * never landing on an unapproved `"Coming soon"` year. Pure.
 */
export const adjacentPlayableYear = (ready = [], currentYear, dir = 1) => {
  const list = ready
    .filter((y) => y.count > 0)
    .map((y) => y.year)
    .sort((a, b) => a - b);
  if (!list.length) return null;
  const idx = list.indexOf(Number(currentYear));
  if (idx === -1) {
    return dir > 0
      ? (list.find((y) => y > currentYear) ?? null)
      : ([...list].reverse().find((y) => y < currentYear) ?? null);
  }
  return list[idx + dir] ?? null;
};
