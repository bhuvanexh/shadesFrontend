// ⚠️  SAMPLE DATA — replaced by the events API (GET /events) in Phase 3.
//
// Shaped to PRODUCT.md §6.1 so the swap to real data is a source change and not a
// reshape of every consumer. Adapted from docs/prototype/ncr-map-prototype.html,
// recategorised to the eight v2 shades (art → film_art, fitness → move,
// heritage → walks, and the book swap → books).
//
// Times are generated RELATIVE TO NOW IN IST, and always resolve to the future, so
// the map is never empty regardless of when someone opens it.

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000; // PRODUCT.md §6.1: absent endsAt ⇒ +3h
const SHORT_LABELS = [
  'Jazz',
  'Indie gig',
  'Qawwali',
  'Lo-fi DJ',
  'Salsa',
  'Disco',
  'Open mic',
  'Crowd work',
  'Stand-up',
  'Improv',
  'Short films',
  'Life drawing',
  'Art walk',
  'Zines',
  'Book swap',
  'Poetry',
  'Book club',
  'Urdu circle',
  'Food walk',
  'Momo crawl',
  'Bake market',
  'Supper club',
  '5K run',
  'Yoga',
  'Night ride',
  'Trail run',
  'Pickleball',
  'AI demos',
  'Design roast',
  'Board games',
  'Ruins walk',
  'Photo walk',
  'Night walk',
  'Birding',
];

/** Today's date and weekday as they are in Delhi, not in the viewer's timezone. */
const istToday = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const dowNames = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    y: Number(get('year')),
    m: Number(get('month')),
    d: Number(get('day')),
    dow: dowNames[get('weekday')] ?? 0,
  };
};

/**
 * An IST wall-clock time → a real UTC Date.
 *
 * IST is a fixed +5:30 with no DST, so subtracting the offset from a UTC-built
 * timestamp is exact. Date.UTC normalises day overflow, so dayOffset can push past
 * month and year ends safely.
 */
const istAt = (base, dayOffset, hh, mm) =>
  new Date(Date.UTC(base.y, base.m - 1, base.d + dayOffset, hh, mm) - IST_OFFSET_MS);

const DOW = { fri: 5, sat: 6, sun: 0 };

/**
 * Resolve a { day, at } rule to a future Date.
 *   'today'    → today, rolled to tomorrow if the time has already passed
 *   'tomorrow' → tomorrow
 *   'fri'|'sat'|'sun' → the coming occurrence, rolled a week on if already past
 */
const resolveStart = (rule, base, now) => {
  const [hh, mm] = rule.at;

  if (rule.day === 'tomorrow') return istAt(base, 1, hh, mm);

  if (rule.day === 'today') {
    const t = istAt(base, 0, hh, mm);
    return t > now ? t : istAt(base, 1, hh, mm);
  }

  const target = DOW[rule.day];
  let offset = (target - base.dow + 7) % 7;
  let t = istAt(base, offset, hh, mm);
  if (t <= now) t = istAt(base, offset + 7, hh, mm);
  return t;
};

const free = { kind: 'free' };
const paid = (amountInr) => ({ kind: 'paid', amountInr });
const unknown = { kind: 'unknown' };

// [title, shade, venueName, area, lng, lat, dayRule, price, organiserHandle, description]
const RAW = [
  [
    'Sunday jazz at the Piano Room',
    'music',
    'Piano Man Jazz Club',
    'Safdarjung',
    77.197,
    28.564,
    { day: 'today', at: [21, 0] },
    paid(700),
    '@pianomanjazz',
    'A house trio with open-mic sit-ins after 11.',
  ],
  [
    'Indie night, three bands',
    'music',
    'Summer House Cafe',
    'Hauz Khas',
    77.202,
    28.553,
    { day: 'today', at: [20, 30] },
    paid(500),
    '@summerhousecafe',
    'Three Delhi indie acts, 40-minute sets, free before 9.',
  ],
  [
    'Qawwali at the dargah',
    'music',
    'Nizamuddin Dargah',
    'Nizamuddin',
    77.2415,
    28.5912,
    { day: 'today', at: [18, 30] },
    free,
    '@nizamuddinbasti',
    'Thursday qawwali in the courtyard. Get there early.',
  ],
  [
    'Lo-fi rooftop session',
    'music',
    'Rooftop',
    'Shahpur Jat',
    77.215,
    28.549,
    { day: 'tomorrow', at: [19, 0] },
    paid(400),
    '@shahpurjatsessions',
    'Vinyl-only DJ set with sunset over Siri Fort.',
  ],
  [
    'Salsa social',
    'music',
    'Dance studio',
    'Indirapuram',
    77.369,
    28.641,
    { day: 'tomorrow', at: [20, 0] },
    paid(300),
    '@delhisalsa',
    'Beginner class at 8, dancing from 9.',
  ],
  [
    'Disco till late',
    'music',
    'Worldmark',
    'Aerocity',
    77.1225,
    28.55,
    { day: 'sat', at: [22, 0] },
    paid(1200),
    '@aerocitynights',
    'House and disco until the metro stops.',
  ],

  [
    'Open mic, first-timers welcome',
    'comedy',
    'Cafe in Khirki Extension',
    'Khirki',
    77.218,
    28.53,
    { day: 'today', at: [20, 0] },
    paid(200),
    '@delhiopenmic',
    'Five minutes each. Sign up at the door.',
  ],
  [
    'Crowd work special',
    'comedy',
    'Akshara Theatre',
    'Connaught Place',
    77.208,
    28.627,
    { day: 'tomorrow', at: [19, 30] },
    paid(600),
    '@aksharatheatre',
    'One comic, no script, all audience.',
  ],
  [
    'Hinglish stand-up night',
    'comedy',
    'Epicentre',
    'Gurugram',
    77.073,
    28.453,
    { day: 'fri', at: [20, 0] },
    paid(500),
    '@epicentregurgaon',
    'Six comics, mixed Hindi and English sets.',
  ],
  [
    'Improv jam',
    'comedy',
    'Studio Safdarjung',
    'Safdarjung',
    77.201,
    28.57,
    { day: 'sun', at: [18, 0] },
    paid(350),
    '@improvcomedymumbai',
    'Bring a suggestion, leave with a scene.',
  ],

  [
    'Short films + Q&A',
    'film_art',
    'India Habitat Centre',
    'Lodhi',
    77.225,
    28.589,
    { day: 'today', at: [19, 0] },
    free,
    '@habitatfilmclub',
    'Four student shorts, directors in the room.',
  ],
  [
    'Life drawing, all levels',
    'film_art',
    'Studio in Lado Sarai',
    'Lado Sarai',
    77.19,
    28.526,
    { day: 'tomorrow', at: [11, 0] },
    paid(800),
    '@ladosaraistudio',
    'Bring paper. Charcoal on us.',
  ],
  [
    'New South Asian art walk',
    'film_art',
    'Museum',
    'Saket',
    77.217,
    28.528,
    { day: 'sat', at: [16, 0] },
    paid(250),
    '@kiranNadarMuseum',
    'A guided hour through the new wing.',
  ],
  [
    'Zine-making afternoon',
    'film_art',
    'Community space',
    'Majnu ka Tilla',
    77.2275,
    28.7005,
    { day: 'sun', at: [15, 0] },
    paid(450),
    '@delhizinefest',
    'Cut, paste, print. Take home a riso copy.',
  ],

  [
    'Book swap in the park',
    'books',
    'Nehru Park',
    'Chanakyapuri',
    77.185,
    28.581,
    { day: 'sat', at: [10, 0] },
    free,
    '@delhibookswap',
    'Bring one book, leave with another.',
  ],
  [
    'Poetry at the bookshop',
    'books',
    'Independent bookshop',
    'Khan Market',
    77.2273,
    28.6003,
    { day: 'today', at: [18, 30] },
    free,
    '@khanmarketbooks',
    'Open reading. Six slots, five minutes each.',
  ],
  [
    'Book club: translated fiction',
    'books',
    'Cafe',
    'GK II',
    77.2375,
    28.547,
    { day: 'tomorrow', at: [17, 0] },
    paid(150),
    '@delhireads',
    'This month: a Malayalam novel in translation.',
  ],
  [
    'Urdu reading circle',
    'books',
    'Library',
    'Chandni Chowk',
    77.2303,
    28.6506,
    { day: 'sun', at: [11, 0] },
    free,
    '@urduhalqa',
    'Beginners welcome. Text provided in Devanagari too.',
  ],

  [
    'Old Delhi food walk',
    'food',
    'Jama Masjid, Gate 1',
    'Chandni Chowk',
    77.2334,
    28.6507,
    { day: 'tomorrow', at: [17, 30] },
    paid(1500),
    '@olddelhifoodwalk',
    'Eight stops, from nihari to shahi tukda.',
  ],
  [
    'Momo crawl',
    'food',
    'Majnu ka Tilla',
    'Majnu ka Tilla',
    77.2268,
    28.7015,
    { day: 'sat', at: [13, 0] },
    paid(600),
    '@momocrawldelhi',
    'Laphing, thukpa and butter tea.',
  ],
  [
    'Home bakers market',
    'food',
    'Dilli Haat',
    'INA',
    77.209,
    28.573,
    { day: 'sun', at: [12, 0] },
    free,
    '@homebakersdelhi',
    'Thirty home bakers, one afternoon.',
  ],
  [
    'Twelve-seat supper club',
    'food',
    'A home in Vasant Vihar',
    'Vasant Vihar',
    77.16,
    28.56,
    { day: 'fri', at: [20, 30] },
    paid(2500),
    '@thetwelveseat',
    'Seven courses at one long table.',
  ],

  [
    'Lodhi Garden 5K',
    'move',
    'Lodhi Garden, Gate 1',
    'Lodhi',
    77.22,
    28.593,
    { day: 'tomorrow', at: [6, 15] },
    free,
    '@lodhirunners',
    'Easy pace, nobody gets left behind. Coffee after.',
  ],
  [
    'Sunrise yoga',
    'move',
    'Sunder Nursery',
    'Nizamuddin',
    77.244,
    28.595,
    { day: 'tomorrow', at: [6, 0] },
    paid(300),
    '@sundernursery',
    'Bring a mat. Beginners up front.',
  ],
  [
    'Night ride past the monuments',
    'move',
    'India Gate lawns',
    'India Gate',
    77.2295,
    28.6129,
    { day: 'today', at: [22, 30] },
    free,
    '@delhicyclists',
    'A 20 km loop through lit-up Lutyens Delhi.',
  ],
  [
    'Aravalli trail run',
    'move',
    'Aravalli Biodiversity Park',
    'Gurugram',
    77.115,
    28.483,
    { day: 'sat', at: [6, 0] },
    free,
    '@aravallirunners',
    '8 km of dirt trails and a few climbs.',
  ],
  [
    'Pickleball social',
    'move',
    'Sports complex',
    'Gurugram',
    77.066,
    28.468,
    { day: 'today', at: [19, 0] },
    paid(400),
    '@pickleballgurgaon',
    'Mixed doubles, paddles to borrow.',
  ],

  [
    'AI side-project demos',
    'tech',
    'Coworking',
    'Okhla',
    77.274,
    28.547,
    { day: 'today', at: [19, 0] },
    free,
    '@delhitechmeetup',
    'Five demos, then pizza.',
  ],
  [
    'Design roast night',
    'tech',
    'Cafe',
    'Cyber Hub',
    77.089,
    28.4955,
    { day: 'tomorrow', at: [19, 30] },
    free,
    '@designdelhi',
    'Bring one screen, get ten honest opinions.',
  ],
  [
    'Board game night',
    'tech',
    'Cafe',
    'Noida Sector 18',
    77.325,
    28.5705,
    { day: 'fri', at: [19, 0] },
    paid(250),
    '@boardgamesnoida',
    'Catan, Codenames and a box of new ones.',
  ],

  [
    'Mehrauli ruins walk',
    'walks',
    'Mehrauli Archaeological Park',
    'Mehrauli',
    77.186,
    28.519,
    { day: 'sat', at: [7, 30] },
    paid(500),
    '@delhiheritagewalks',
    'Tombs, stepwells and stories.',
  ],
  [
    'Qutub at golden hour',
    'walks',
    'Qutub Minar',
    'Mehrauli',
    77.1855,
    28.5245,
    { day: 'today', at: [17, 15] },
    paid(400),
    '@photowalkdelhi',
    'Photo walk as the stone turns orange.',
  ],
  [
    'Walled city by night',
    'walks',
    'Near Red Fort',
    'Chandni Chowk',
    77.241,
    28.656,
    { day: 'sun', at: [21, 0] },
    paid(600),
    '@nightwalksdelhi',
    'Old Delhi lanes, lamp-lit.',
  ],
  [
    'Yamuna birding morning',
    'walks',
    'Yamuna Biodiversity Park',
    'Wazirabad',
    77.228,
    28.725,
    { day: 'sun', at: [6, 30] },
    free,
    '@delhibirdwalks',
    'Bring binoculars if you have them.',
  ],
];

/** Build the sample events, resolved against the current IST clock. */
export const buildSampleEvents = (now = new Date()) => {
  const base = istToday(now);

  return RAW.map(
    ([title, shade, venueName, area, lng, lat, rule, price, organiserHandle, description], i) => {
      const startsAt = resolveStart(rule, base, now);
      return {
        id: `sample-${i}`,
        title,
        shortLabel: SHORT_LABELS[i] || String(title).slice(0, 12),
        shade,
        description,
        startsAt: startsAt.toISOString(),
        endsAt: new Date(startsAt.getTime() + DEFAULT_DURATION_MS).toISOString(),
        venueName,
        area,
        location: { type: 'Point', coordinates: [lng, lat] },
        price,
        organiserHandle,
        sourceUrl: null,
        goingCount: (i * 7) % 23,
      };
    },
  );
};

export default buildSampleEvents;
