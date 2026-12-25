import { stock } from './contents';

// Taste-built rooms (Phase 55, spec §8). The server says which object each favourite brings
// (`item.object`); this file decides which ones stand where, which colours the room takes, and the
// words for them. Pure, unit-tested; the shapes are in objects.js.

/** Every object: where it can stand (first choice first), and its name. */
export const OBJECTS = Object.freeze({
  harmonium: { slots: ['rug'], name: 'The harmonium' },
  tabla: { slots: ['rug'], name: 'The tabla' },
  decks: { slots: ['rug'], name: 'The decks', many: true },
  chess: { slots: ['rug'], name: 'The chess board' },
  typewriter: { slots: ['rug'], name: 'The typewriter' },
  chai: { slots: ['rug'], name: 'The chai' },
  guitar: { slots: ['corner', 'side'], name: 'The guitar' },
  mic: { slots: ['corner', 'side'], name: 'The mic' },
  hatstand: { slots: ['corner'], name: 'The hat and coat', many: true },
  camera: { slots: ['side', 'corner'], name: 'The camera' },
  projector: { slots: ['side', 'corner'], name: 'The projector' },
  telescope: { slots: ['side', 'corner'], name: 'The telescope' },
  cricket: { slots: ['corner', 'side'], name: 'The bat and stumps', many: true },
  amp: { slots: ['side'], name: 'The amp' },
  boombox: { slots: ['side', 'shelf'], name: 'The boombox' },
  dhol: { slots: ['side'], name: 'The dhol' },
  popcorn: { slots: ['side'], name: 'The popcorn' },
  disco: { slots: ['hang'], name: 'The disco ball' },
  kite: { slots: ['hang'], name: 'The patang' },
  lantern: { slots: ['hang', 'shelf'], name: 'The lantern' },
  radio: { slots: ['shelf'], name: 'The radio' },
  rocket: { slots: ['shelf'], name: 'The rocket' },
  flowers: { slots: ['shelf'], name: 'The roses', many: true },
  bonsai: { slots: ['shelf'], name: 'The bonsai' },
});

/** The rug always has something on it: carrom, unless their taste says otherwise. */
export const RUG_DEFAULT = 'carrom';

const LISTS = ['music', 'films', 'books'];

/**
 * Which objects stand in someone's room: → [{ id, slot, title }], where `title` is the favourite that
 * brought it. Taken in turns, #1 of each shade first, so no shade fills the room by itself.
 */
export const chooseObjects = (profile) => {
  const room = stock(profile, null);
  const names = (profile?.shades || []).flatMap((s) =>
    ['artists', 'directors', 'authors'].flatMap((list) =>
      (s.lists?.[list] || []).map((e) => ({ item: e.item, title: e.item?.title, shade: s.shade })),
    ),
  );
  const rows = LISTS.map((id, i) => [
    ...room[id],
    ...names.filter((n) => n.shade === ['music', 'film', 'books'][i]),
  ]);
  const taken = {};
  const used = new Set();
  const longest = Math.max(0, ...rows.map((r) => r.length));
  for (let rank = 0; rank < longest; rank += 1)
    for (const row of rows) {
      const thing = row[rank];
      const id = thing?.item?.object;
      if (!OBJECTS[id] || used.has(id)) continue;
      const slot = OBJECTS[id].slots.find((s) => !taken[s]);
      if (!slot) continue;
      used.add(id);
      taken[slot] = { id, slot, title: thing.title };
    }
  return Object.values(taken);
};

/** "The harmonium is here because of Kun Faya Kun." */
export const objectWords = ({ id, title }) =>
  `${OBJECTS[id].name} ${OBJECTS[id].many ? 'are' : 'is'} here because of ${title}.`;

// ── Colours ────────────────────────────────────────────────────────────────
// `hue` turns the wall colour of whichever light is on; the rest is cloth.
export const PALETTES = Object.freeze({
  classic: {
    hue: 0,
    chair: '#22908f',
    board: '#2c8c8b',
    cover: '#f27d66',
    fold: '#ffe3c6',
    throw: '#2f7f9f',
    pillow: '#ffc77f',
    bolster: '#7d62c9',
    cushions: ['#7d62c9', '#ffb347'],
    curtain: ['#f0b7a4', '#d99a8a'],
    rug: { base: '#b93b4f', trim: '#f3d9b0', band: '#26365f', pop: '#e58a4e', edge: '#8d2b3c' },
  },
  mehfil: {
    hue: 0.13,
    chair: '#a92f62',
    board: '#7d2148',
    cover: '#f0a63a',
    fold: '#ffe9c2',
    throw: '#a92f62',
    pillow: '#ffd27a',
    bolster: '#2f7d6b',
    cushions: ['#2f7d6b', '#d9366f'],
    curtain: ['#f6c453', '#dca23a'],
    rug: { base: '#7d2148', trim: '#ffd27a', band: '#23594d', pop: '#e8743b', edge: '#571632' },
  },
  street: {
    hue: -0.1,
    chair: '#3947c9',
    board: '#2a2f6b',
    cover: '#2f3d8f',
    fold: '#c9f27b',
    throw: '#ff5fa8',
    pillow: '#7be0e8',
    bolster: '#c9f27b',
    cushions: ['#ff5fa8', '#7be0e8'],
    curtain: ['#8fa0ff', '#6f7ee0'],
    rug: { base: '#262a5e', trim: '#7be0e8', band: '#ff5fa8', pop: '#c9f27b', edge: '#191c42' },
  },
  garage: {
    hue: 0.22,
    chair: '#2d2a35',
    board: '#3b3642',
    cover: '#8f2435',
    fold: '#e9dfd2',
    throw: '#3b3642',
    pillow: '#d8cbb9',
    bolster: '#c9732f',
    cushions: ['#c9732f', '#8f2435'],
    curtain: ['#b9a28f', '#9c8472'],
    rug: { base: '#33303b', trim: '#e9dfd2', band: '#8f2435', pop: '#c9732f', edge: '#201e26' },
  },
  garden: {
    hue: -0.2,
    chair: '#6f9150',
    board: '#54753d',
    cover: '#f1e2b8',
    fold: '#fff7e2',
    throw: '#c96f3b',
    pillow: '#a9c486',
    bolster: '#c96f3b',
    cushions: ['#c96f3b', '#e8c15a'],
    curtain: ['#f3ecd2', '#d9d0ad'],
    rug: { base: '#54753d', trim: '#f1e2b8', band: '#33502c', pop: '#e8c15a', edge: '#3b5730' },
  },
  library: {
    hue: -0.06,
    chair: '#c08a3e',
    board: '#27406b',
    cover: '#345b93',
    fold: '#efe0c4',
    throw: '#c08a3e',
    pillow: '#efe0c4',
    bolster: '#a63d4a',
    cushions: ['#a63d4a', '#c08a3e'],
    curtain: ['#d6c3a4', '#b9a37f'],
    rug: { base: '#27406b', trim: '#efe0c4', band: '#6b2433', pop: '#c08a3e', edge: '#1b2d4d' },
  },
});

const PALETTE_FOR = {
  harmonium: 'mehfil',
  tabla: 'mehfil',
  dhol: 'mehfil',
  radio: 'mehfil',
  boombox: 'street',
  decks: 'street',
  disco: 'street',
  mic: 'street',
  amp: 'garage',
  hatstand: 'garage',
  guitar: 'garden',
  kite: 'garden',
  bonsai: 'garden',
  flowers: 'garden',
  cricket: 'garden',
  typewriter: 'library',
  chess: 'library',
  lantern: 'library',
  telescope: 'library',
  rocket: 'library',
  projector: 'library',
  camera: 'library',
};

/** The room's colours follow the first object that has a say (music's #1, then film's, then books'). */
export const paletteFor = (objects) =>
  PALETTE_FOR[objects.find((o) => PALETTE_FOR[o.id])?.id] || 'classic';
