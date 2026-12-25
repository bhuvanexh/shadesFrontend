import { describe, expect, it } from 'vitest';
import { OBJECTS, PALETTES, chooseObjects, objectWords, paletteFor } from './roomTaste';
import { SLOT_AT, objectBox } from './objects';
import { cardLines } from './roomCard';
import { outingsFor } from './cat';
import { stock } from './contents';
import { STARTER_DECKS, buildPreviewProfile } from '../../build/starterCrate';

const entry = (title, rank, object, kind = 'song') => ({
  rank,
  item: { id: title, title, kind, ...(object && { object }) },
});
const profile = (music = [], films = [], books = [], more = {}) => ({
  canViewFull: true,
  shades: [
    { shade: 'music', lists: { songs: music, albums: [], artists: more.artists || [] } },
    { shade: 'film', lists: { films, directors: more.directors || [] } },
    { shade: 'books', lists: { books, authors: [] } },
  ],
});

describe('what stands in the room', () => {
  it('gives every shade a say, #1 first, one object per spot, and says why', () => {
    const got = chooseObjects(
      profile(
        [
          entry('Kun Faya Kun', 1, 'harmonium'),
          entry('Namastute', 2, 'boombox'),
          entry('Chaiyya', 3, 'radio'),
        ],
        [entry('Piku', 1, 'popcorn', 'film')],
        [entry('The Trial', 1, 'chess', 'book')],
      ),
    );
    // Popcorn takes the side spot before the boombox (#2), which moves to the shelf; chess has only
    // the rug, and the harmonium is on it.
    expect(got.map((o) => [o.id, o.slot])).toEqual([
      ['harmonium', 'rug'],
      ['popcorn', 'side'],
      ['boombox', 'shelf'],
    ]);
    expect(objectWords(got[0])).toBe('The harmonium is here because of Kun Faya Kun.');
    expect(objectWords({ id: 'flowers', title: 'Tamasha' })).toBe(
      'The roses are here because of Tamasha.',
    );
  });
  it('counts artists and directors after the things with covers', () => {
    const got = chooseObjects(
      profile([entry('A song', 1)], [], [], { artists: [entry('Prateek', 1, 'guitar', 'artist')] }),
    );
    expect(got).toEqual([{ id: 'guitar', slot: 'corner', title: 'Prateek' }]);
  });
  it('is empty, in the classic colours, when nothing is known', () => {
    expect(chooseObjects(profile([entry('x', 1)]))).toEqual([]);
    expect(chooseObjects(profile([entry('x', 1, 'spaceship')]))).toEqual([]);
    expect(chooseObjects(undefined)).toEqual([]);
    expect(paletteFor([])).toBe('classic');
  });
  it('shows a visitor only what the #1s they can see bring', () => {
    const got = chooseObjects({
      canViewFull: false,
      roomPreview: {
        nowPlaying: { title: 'Aadat', kind: 'song', object: 'amp' },
        film: null,
        book: null,
      },
    });
    expect(got).toEqual([{ id: 'amp', slot: 'side', title: 'Aadat' }]);
    expect(paletteFor(got)).toBe('garage');
  });
  it('has a spot for every object, and colours for every palette', () => {
    for (const { slots } of Object.values(OBJECTS))
      for (const s of slots) {
        expect(SLOT_AT[s]).toHaveLength(4);
        expect(objectBox(s)).toHaveLength(2);
      }
    for (const p of Object.values(PALETTES))
      expect(Object.keys(p).sort()).toEqual(Object.keys(PALETTES.classic).sort());
  });
  it('gives every starter pick a real object, a cover, and three picks three objects', () => {
    const all = Object.values(STARTER_DECKS).flat();
    expect(all.filter((i) => !OBJECTS[i.object])).toEqual([]);
    expect(all.filter((i) => !/^https:/.test(i.thumbUrl))).toEqual([]);
    const picks = [STARTER_DECKS.music[2], STARTER_DECKS.film[0], STARTER_DECKS.film[2]];
    expect(chooseObjects(buildPreviewProfile(picks)).map((o) => o.id)).toEqual([
      'harmonium',
      'flowers',
      'hatstand',
    ]);
  });
  it('keeps the cat off the rug’s other things', () => {
    expect(outingsFor(true)).not.toContain(1);
    expect(outingsFor(false)).toContain(1);
  });
});

describe('the story picture', () => {
  it('lists the #1s there are, falling back to a name', () => {
    const room = stock(
      profile([], [entry('Her', 1, null, 'film')], [], {
        artists: [entry('FKJ', 1, null, 'artist')],
      }),
      null,
    );
    expect(cardLines(room)).toEqual([
      { label: 'On repeat', title: 'FKJ' },
      { label: 'Favourite film', title: 'Her' },
    ]);
  });
});
