// Phase 50: Starter crate for the 15-second visual 3D Room Builder (/build), plus shared
// `shades_starter_crate_v1` basket helpers so Rewind (Phase 53) can pre-load kept classics.

export const CRATE_STORAGE_KEY = 'shades_starter_crate_v1';
export const MAX_PER_SHADE = 5;

// The covers are pinned to the original releases (Phase 55): looking them up by name each time was slow
// and sometimes found a compilation. `object` is what the pick brings into the 3D room.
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
      provider: 'itunes',
      providerId: '1130322151',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/8e/f8/85/8ef88544-a6c7-018b-0a75-dc3b6b024fa0/cover.jpg/300x300bb.jpg',
      object: 'radio',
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
      provider: 'itunes',
      providerId: '1833862531',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/c9/8b/f8/c98bf840-7185-9a8f-dfa8-cdceae69c160/3663729085337.jpg/300x300bb.jpg',
      object: 'mic',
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
      provider: 'itunes',
      providerId: '1123241921',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/56/ac/41/56ac41f7-99f3-3eae-3b07-443167292c4e/8902894697408_cover.jpg/300x300bb.jpg',
      object: 'harmonium',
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
      provider: 'itunes',
      providerId: '1804709383',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/8c/3c/10/8c3c1016-be7e-666c-225d-00b671fb38e0/199066150108.jpg/300x300bb.jpg',
      object: 'boombox',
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
      provider: 'itunes',
      providerId: '1109715168',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png/300x300bb.jpg',
      object: 'amp',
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
      provider: 'itunes',
      providerId: '1121136870',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/69/9d/1e/699d1e5f-9fb9-a4a9-3fe0-6cae29b7dd49/8902894626033_cover.jpg/300x300bb.jpg',
      object: 'guitar',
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
      provider: 'itunes',
      providerId: '1146195714',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bb/45/68/bb4568f3-68cd-619d-fbcb-4e179916545d/BlondCover-Final.jpg/300x300bb.jpg',
      object: 'mic',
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
      provider: 'itunes',
      providerId: '1134701727',
      thumbUrl:
        'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/eb/1b/38/eb1b3835-41fd-de2e-2550-4e9780fa6443/8902894623056_cover.jpg/300x300bb.jpg',
      object: 'radio',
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
      provider: 'tmdb',
      providerId: '843',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/8BgGbbWiLNhPtkMkN0gGTnbtvBv.jpg',
      object: 'flowers',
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
      provider: 'tmdb',
      providerId: '339274',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/8Ktf15qGVFYQ6CdBtBgCDM96UMC.jpg',
      object: 'flowers',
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
      provider: 'tmdb',
      providerId: '117691',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/xAy208Znkingmfnb5ZbULwLyIwW.jpg',
      object: 'hatstand',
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
      provider: 'tmdb',
      providerId: '76',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/kf1Jb1c2JAOqjuzA3H4oDM263uB.jpg',
      object: 'flowers',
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
      provider: 'tmdb',
      providerId: '79464',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/cJZC9riwrdATBUonkZJZD6y9g40.jpg',
      object: 'mic',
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
      provider: 'tmdb',
      providerId: '14752',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/c6Cicaf2FFmfcInfsbPTxMLk5CS.jpg',
      object: 'popcorn',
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
      provider: 'tmdb',
      providerId: '550',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/jSziioSwPVrOy9Yow3XhWIBDjq1.jpg',
      object: 'projector',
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
      provider: 'tmdb',
      providerId: '332835',
      thumbUrl: 'https://image.tmdb.org/t/p/w342/yo7EZWiLpLGhqs3YnlDGDBPjfTb.jpg',
      object: 'popcorn',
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
      thumbUrl: 'https://covers.openlibrary.org/b/id/4982600-M.jpg',
      object: 'bonsai',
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
      thumbUrl: 'https://covers.openlibrary.org/b/id/14598226-M.jpg',
      object: 'flowers',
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
      provider: 'openlibrary',
      providerId: 'OL1052133W',
      thumbUrl: 'https://covers.openlibrary.org/b/id/10513792-M.jpg',
      object: 'chai',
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
      provider: 'openlibrary',
      providerId: 'OL10528180W',
      thumbUrl: 'https://covers.openlibrary.org/b/id/6781720-M.jpg',
      object: 'chai',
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
      thumbUrl: 'https://covers.openlibrary.org/b/id/13613167-M.jpg',
      object: 'bonsai',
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
      thumbUrl: 'https://covers.openlibrary.org/b/id/12820198-M.jpg',
      object: 'chess',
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
      provider: 'openlibrary',
      providerId: 'OL9740815W',
      thumbUrl: 'https://covers.openlibrary.org/b/id/2787359-M.jpg',
      object: 'chai',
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
      provider: 'openlibrary',
      providerId: 'OL1865528W',
      thumbUrl: 'https://covers.openlibrary.org/b/id/8477115-M.jpg',
      object: 'typewriter',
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
    object: raw.object || null,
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

/** Typed picks have no genres yet: their object until the server knows better. */
const PLAIN_OBJECT = { song: 'radio', film: 'projector', book: 'typewriter' };

/** Build a mock `profile` shape so `<Diorama previewMode profile={...} />` renders immediately! Pure. */
export const buildPreviewProfile = (
  picks,
  { username = 'your_room', avatarId = 'av04', roomSkin = 'night' } = {},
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
        object: p.object || PLAIN_OBJECT[p.kind] || null,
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
