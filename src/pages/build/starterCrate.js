// Phase 50: Starter crate for the 15-second visual 3D Room Builder (/build), plus shared
// `shades_starter_crate_v1` basket helpers so Rewind (Phase 53) can pre-load kept classics.

export const CRATE_STORAGE_KEY = 'shades_starter_crate_v1';
export const MAX_PER_SHADE = 5;

export const STARTER_DECKS = Object.freeze({
  music: [
    {
      id: 'm-chaiyya',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Chaiyya Chaiyya',
      subtitle: 'Sukhwinder Singh · 1998',
      accent: '#ff4f96',
      bg: '#2b091c',
      tag: '98 ANTHEM',
    },
    {
      id: 'm-pcrc',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Memory Box',
      subtitle: 'Peter Cat Recording Co. · 2019',
      accent: '#ffb547',
      bg: '#261808',
      tag: 'DELHI CULT',
    },
    {
      id: 'm-kunfaya',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Kun Faya Kun',
      subtitle: 'A.R. Rahman · 2011',
      accent: '#ffd479',
      bg: '#221707',
      tag: 'NIZAMUDDIN 2AM',
    },
    {
      id: 'm-sm',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Namastute',
      subtitle: 'Seedhe Maut · 2021',
      accent: '#a6ff4d',
      bg: '#102109',
      tag: 'DELHI DHH',
    },
    {
      id: 'm-radiohead',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Weird Fishes/Arpeggi',
      subtitle: 'Radiohead · 2007',
      accent: '#3de8ff',
      bg: '#071f29',
      tag: 'IN RAINBOWS',
    },
    {
      id: 'm-aditi',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Kabhi Kabhi Aditi',
      subtitle: 'Rashid Ali · 2008',
      accent: '#ff7ae6',
      bg: '#240b24',
      tag: '2008 CORE',
    },
    {
      id: 'm-frank',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Pink + White',
      subtitle: 'Frank Ocean · 2016',
      accent: '#ff9fc4',
      bg: '#29121e',
      tag: 'BLONDE',
    },
    {
      id: 'm-kk',
      shade: 'music',
      list: 'songs',
      kind: 'song',
      title: 'Labon Ko',
      subtitle: 'KK · 2007',
      accent: '#7aa7ff',
      bg: '#0b1830',
      tag: 'RING ROAD DRIVE',
    },
  ],
  film: [
    {
      id: 'f-itmfl',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'In the Mood for Love',
      subtitle: 'Wong Kar-wai · 2000',
      accent: '#ff3b6b',
      bg: '#2b0711',
      tag: 'CHUNGKING VIBE',
    },
    {
      id: 'f-tamasha',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Tamasha',
      subtitle: 'Imtiaz Ali · 2015',
      accent: '#ffb547',
      bg: '#271706',
      tag: 'HAUZ KHAS LORE',
    },
    {
      id: 'f-gow',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Gangs of Wasseypur',
      subtitle: 'Anurag Kashyap · 2012',
      accent: '#ff7a2f',
      bg: '#291105',
      tag: 'CULT CLASSIC',
    },
    {
      id: 'f-before',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Before Sunrise',
      subtitle: 'Richard Linklater · 1995',
      accent: '#7aa7ff',
      bg: '#0c182c',
      tag: 'VIENNA NIGHT',
    },
    {
      id: 'f-rockstar',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Rockstar',
      subtitle: 'Imtiaz Ali · 2011',
      accent: '#ff5e57',
      bg: '#290a0a',
      tag: 'DELHI WINTER',
    },
    {
      id: 'f-dch',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Dil Chahta Hai',
      subtitle: 'Farhan Akhtar · 2001',
      accent: '#3de8ff',
      bg: '#07222b',
      tag: 'GOA PLAN',
    },
    {
      id: 'f-fightclub',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Fight Club',
      subtitle: 'David Fincher · 1999',
      accent: '#ff4f96',
      bg: '#26081a',
      tag: 'FIRST RULE',
    },
    {
      id: 'f-piku',
      shade: 'film',
      list: 'films',
      kind: 'film',
      title: 'Piku',
      subtitle: 'Shoojit Sircar · 2015',
      accent: '#c8ff87',
      bg: '#152208',
      tag: 'CR PARK TO KOLKATA',
    },
  ],
  books: [
    {
      id: 'b-kafka',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'Kafka on the Shore',
      subtitle: 'Haruki Murakami · 2002',
      accent: '#ffb547',
      bg: '#261808',
      tag: '2AM SURREAL',
    },
    {
      id: 'b-whitenights',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'White Nights',
      subtitle: 'Fyodor Dostoevsky · 1848',
      accent: '#97f2ff',
      bg: '#0a1e26',
      tag: 'YEARNING',
    },
    {
      id: 'b-gost',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'The God of Small Things',
      subtitle: 'Arundhati Roy · 1997',
      accent: '#a6ff4d',
      bg: '#10210a',
      tag: 'BOOKER 97',
    },
    {
      id: 'b-gunahon',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'Gunahon Ka Devta',
      subtitle: 'Dharamvir Bharati · 1949',
      accent: '#ff9fc4',
      bg: '#290f1d',
      tag: 'ALLAHABAD CLASSIC',
    },
    {
      id: 'b-norwegian',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'Norwegian Wood',
      subtitle: 'Haruki Murakami · 1987',
      accent: '#ff5e57',
      bg: '#260b0b',
      tag: 'TOKYO 1969',
    },
    {
      id: 'b-meta',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'The Metamorphosis',
      subtitle: 'Franz Kafka · 1915',
      accent: '#d8dbe3',
      bg: '#171920',
      tag: 'EXISTENTIAL',
    },
    {
      id: 'b-tiger',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'The White Tiger',
      subtitle: 'Aravind Adiga · 2008',
      accent: '#ff8a3d',
      bg: '#291406',
      tag: 'GURGAON NOIR',
    },
    {
      id: 'b-belljar',
      shade: 'books',
      list: 'books',
      kind: 'book',
      title: 'The Bell Jar',
      subtitle: 'Sylvia Plath · 1963',
      accent: '#b68cff',
      bg: '#1b102b',
      tag: 'FIG TREE',
    },
  ],
});

const SHADE_FOR_KIND = {
  song: { shade: 'music', list: 'songs' },
  album: { shade: 'music', list: 'albums' },
  artist: { shade: 'music', list: 'artists' },
  film: { shade: 'film', list: 'films' },
  book: { shade: 'books', list: 'books' },
};

export const normalizePick = (raw) => {
  if (!raw || !raw.title) return null;
  const target = SHADE_FOR_KIND[raw.kind] || {
    shade: raw.shade || 'music',
    list: raw.list || 'songs',
  };
  return {
    id: raw.id || `${target.shade}:${String(raw.title).toLowerCase()}`,
    shade: target.shade,
    list: target.list,
    kind: raw.kind || 'song',
    title: String(raw.title).trim(),
    subtitle: String(raw.subtitle || raw.creator || '').trim(),
    thumbUrl: raw.thumbUrl || null,
    provider: raw.provider || null,
    providerId: raw.providerId || null,
    accent: raw.accent || '#ff4f96',
    bg: raw.bg || '#1a1224',
    tag: raw.tag || target.shade.toUpperCase(),
  };
};

/** Toggle an item in the picked crate (max 5 per shade). Pure. */
export const toggleCratePick = (picks, rawItem) => {
  const item = normalizePick(rawItem);
  if (!item) return { picks, status: 'invalid' };
  const exists = picks.some(
    (p) =>
      p.id === item.id ||
      (p.shade === item.shade && p.title.toLowerCase() === item.title.toLowerCase()),
  );
  if (exists) {
    return {
      picks: picks.filter(
        (p) =>
          !(
            p.id === item.id ||
            (p.shade === item.shade && p.title.toLowerCase() === item.title.toLowerCase())
          ),
      ),
      status: 'removed',
    };
  }
  const inShade = picks.filter((p) => p.shade === item.shade).length;
  if (inShade >= MAX_PER_SHADE) {
    return { picks, status: 'shade_full', shade: item.shade };
  }
  return { picks: [...picks, item], status: 'added' };
};

/** Build a mock `profile` shape so `<Room3D previewMode profile={...} />` renders immediately! Pure. */
export const buildPreviewProfile = (
  picks,
  { username = 'your_room', avatarId = 'av04', roomSkin = 'chungking' } = {},
) => {
  const byShade = {
    music: { albums: [], songs: [], artists: [] },
    film: { films: [], directors: [] },
    books: { books: [], authors: [] },
  };
  for (const p of picks) {
    const bucket = byShade[p.shade]?.[p.list];
    if (!bucket) continue;
    bucket.push({
      rank: bucket.length + 1,
      item: {
        id: p.id,
        kind: p.kind,
        title: p.title,
        subtitle: p.subtitle,
        thumbUrl: p.thumbUrl || null,
        provider: p.provider || 'text',
        providerId: p.providerId || p.title,
        verified: Boolean(p.provider && p.provider !== 'text'),
      },
    });
  }
  const shades = Object.entries(byShade)
    .filter(([, lists]) => Object.values(lists).some((arr) => arr.length > 0))
    .map(([shade, lists]) => ({ shade, lists }));

  return {
    _id: 'preview',
    username,
    avatarId,
    roomSkin,
    canViewFull: true,
    isSelf: true,
    unlockedShades: shades.map((s) => s.shade),
    shades,
  };
};

/** Group picks into `{ shadeId, lists }` payloads ready for `PUT /users/me/shades/:shade`. Pure. */
export const toShadePayloads = (picks) => {
  const grouped = {};
  for (const p of picks) {
    grouped[p.shade] ||= {};
    grouped[p.shade][p.list] ||= [];
    const entry =
      p.provider && p.provider !== 'text' && p.providerId
        ? { provider: p.provider, providerId: String(p.providerId) }
        : { text: p.title };
    grouped[p.shade][p.list].push(entry);
  }
  return Object.entries(grouped).map(([shadeId, lists]) => ({ shadeId, lists }));
};

const entryOf = (item) =>
  item?.provider && item.provider !== 'text' && item.providerId
    ? { provider: item.provider, providerId: String(item.providerId) }
    : { text: item?.title };
const sameEntry = (e) =>
  e.text ? `t:${e.text.trim().toLowerCase()}` : `${e.provider}:${e.providerId}`;

/**
 * Add crate picks to the shades someone already has: saving a shade replaces it, so everything in it
 * goes back first, in order, and new picks join at the end (up to `max` per list, as the server allows). Pure.
 * mine: GET /users/me/shades → [{ shade, lists: { songs: [{ rank, item }] } }].
 */
export const mergeIntoShades = (payloads, mine = [], max = MAX_PER_SHADE) =>
  payloads.map(({ shadeId, lists }) => {
    const have = mine.find((s) => s.shade === shadeId);
    const out = {};
    for (const [id, entries] of Object.entries(have?.lists || {}))
      if (entries?.length) out[id] = entries.map((e) => entryOf(e.item));
    for (const [id, entries] of Object.entries(lists)) {
      const kept = out[id] || [];
      const titles = new Set(
        (have?.lists?.[id] || []).map((e) => e.item?.title?.trim().toLowerCase()),
      );
      const keys = new Set(kept.map(sameEntry));
      out[id] = [
        ...kept,
        ...entries.filter(
          (e) => !keys.has(sameEntry(e)) && !(e.text && titles.has(e.text.trim().toLowerCase())),
        ),
      ].slice(0, Math.max(max, kept.length));
    }
    return { shadeId, lists: out };
  });

export const readSavedCrate = () => {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CRATE_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(normalizePick).filter(Boolean) : [];
  } catch {
    return [];
  }
};

export const writeSavedCrate = (picks) => {
  try {
    window.localStorage.setItem(CRATE_STORAGE_KEY, JSON.stringify(picks));
  } catch {
    /* private mode */
  }
};

export const pushToSavedCrate = (rawItem) => {
  const current = readSavedCrate();
  const res = toggleCratePick(current, rawItem);
  if (res.status === 'added') writeSavedCrate(res.picks);
  return res;
};
