// Room (Phase 42, spec §8): pure helpers. A person's shades become three walls: a record crate
// (music), posters (film) and a bookshelf (books). Things with covers hang or stand on the wall;
// artists, directors and authors (no images, spec §5.2) become name plaques under them.

export const WALLS = Object.freeze([
  {
    shade: 'music',
    look: 'crate',
    label: 'the crate',
    covers: ['albums', 'songs'],
    names: 'artists',
    add: 'Add music',
  },
  {
    shade: 'film',
    look: 'posters',
    label: 'the wall',
    covers: ['films'],
    names: 'directors',
    add: 'Add films',
  },
  {
    shade: 'books',
    look: 'shelf',
    label: 'the shelf',
    covers: ['books'],
    names: 'authors',
    add: 'Add books',
  },
]);

const entryOf = (listId) => (e) => ({
  key: `${listId}:${e.item?.id || e.item?.title}:${e.rank}`,
  rank: e.rank,
  title: e.item?.title || '',
  subtitle: e.item?.subtitle || '',
  thumbUrl: e.item?.thumbUrl || null,
  kind: e.item?.kind,
  item: e.item,
});

/**
 * profile: GET /users/:username. Full profiles carry `shades` ({ shade, lists: { listId: [{ rank,
 * item }] } }); gated ones only `topItems` ({ music: { title }, … }).
 * → three walls in a fixed order: [{ shade, look, label, add, covers: [...], names: [...], empty }]
 */
export const roomWalls = (profile) => {
  const shades = profile?.shades || [];
  return WALLS.map((wall) => {
    const shade = shades.find((s) => s.shade === wall.shade);
    let covers = [];
    let names = [];
    if (shade) {
      covers = wall.covers.flatMap((listId) => (shade.lists?.[listId] || []).map(entryOf(listId)));
      names = (shade.lists?.[wall.names] || []).map(entryOf(wall.names));
    } else if (!profile?.canViewFull) {
      // A gated visitor (e.g. from an IG-bio link) sees the #1 cover/record per wall (spec §8).
      const previewKey =
        wall.shade === 'music' ? 'nowPlaying' : wall.shade === 'film' ? 'film' : 'book';
      const top = profile?.roomPreview?.[previewKey] || profile?.topItems?.[wall.shade];
      if (top) {
        const listTag = wall.shade === 'music' && top.kind === 'song' ? 'songs' : 'top';
        covers = [entryOf(listTag)({ rank: 1, item: top })];
      }
    }
    return {
      shade: wall.shade,
      look: wall.look,
      label: wall.label,
      add: wall.add,
      covers,
      names,
      empty: covers.length === 0 && names.length === 0,
    };
  });
};

/** A small, stable tilt for a cover (−3° to 3°), so the wall looks hung by hand. */
export const tiltFor = (text) => {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) | 0;
  return ((Math.abs(h) % 61) - 30) / 10;
};

/** Room's tabs. Visitors see the room and plans; you also see people and settings. */
export const tabsFor = (isSelf) =>
  isSelf
    ? [
        { id: '', label: 'Room' },
        { id: 'plans', label: 'Plans' },
        { id: 'people', label: 'People' },
        { id: 'settings', label: 'Settings' },
      ]
    : [
        { id: '', label: 'Room' },
        { id: 'plans', label: 'Plans' },
      ];

/** The tab in the URL, or Room when it's unknown for this viewer. */
export const tabFrom = (segment, isSelf) =>
  tabsFor(isSelf).some((t) => t.id === segment) ? segment : '';
