import { describe, expect, it } from 'vitest';
import {
  STARTER_DECKS,
  buildPreviewProfile,
  isPicked,
  mergeIntoShades,
  toShadePayloads,
  toggleCratePick,
} from './starterCrate';

describe('picks for a new room', () => {
  it('adds, deduplicates and enforces max 5 items per shade', () => {
    let picks = [];
    for (let i = 0; i < 5; i += 1) {
      const r = toggleCratePick(picks, STARTER_DECKS.film[i]);
      expect(r.status).toBe('added');
      picks = r.picks;
    }
    const sixth = toggleCratePick(picks, STARTER_DECKS.film[5]);
    expect(sixth.status).toBe('shade_full');

    // Found by search: another id, the same film.
    const { provider, providerId } = STARTER_DECKS.film[1];
    expect(isPicked(picks, 'film', { title: 'x', provider, providerId })).toBe(true);
    expect(isPicked(picks, 'books', STARTER_DECKS.film[1])).toBe(false);

    const removed = toggleCratePick(picks, STARTER_DECKS.film[0]);
    expect(removed.status).toBe('removed');
    expect(removed.picks).toHaveLength(4);
  });

  it('adds to an existing shade and never drops what is in it', () => {
    const mine = [
      {
        shade: 'music',
        lists: {
          artists: [{ rank: 1, item: { title: 'FKJ', provider: 'itunes', providerId: '1' } }],
          songs: [
            { rank: 1, item: { title: 'Mine', provider: 'itunes', providerId: '7' } },
            { rank: 2, item: { title: 'Typed', provider: 'text', providerId: 'x' } },
          ],
        },
      },
    ];
    const add = [
      { provider: 'itunes', providerId: '7' },
      { provider: 'itunes', providerId: '9' },
      { text: 'typed' },
    ];
    expect(mergeIntoShades([{ shadeId: 'music', lists: { songs: add } }], mine)).toEqual([
      {
        shadeId: 'music',
        lists: {
          artists: [{ provider: 'itunes', providerId: '1' }],
          songs: [
            { provider: 'itunes', providerId: '7' },
            { text: 'Typed' },
            { provider: 'itunes', providerId: '9' },
          ],
        },
      },
    ]);
    const full = [
      {
        shade: 'film',
        lists: { films: Array.from({ length: 5 }, (_, i) => ({ item: { title: `F${i}` } })) },
      },
    ];
    expect(
      mergeIntoShades([{ shadeId: 'film', lists: { films: [{ text: 'New' }] } }], full)[0].lists
        .films,
    ).toEqual(Array.from({ length: 5 }, (_, i) => ({ text: `F${i}` })));
  });

  it('builds a room-ready preview profile and clean save payloads', () => {
    const picks = [
      {
        ...STARTER_DECKS.music[0],
        provider: 'itunes',
        providerId: '12345',
        thumbUrl: 'https://img/1.jpg',
      },
      STARTER_DECKS.film[0],
      STARTER_DECKS.books[0],
    ];
    const profile = buildPreviewProfile(picks, { username: 'kabir', roomSkin: 'rain' });
    expect(profile.roomSkin).toBe('rain');
    expect(profile.unlockedShades).toEqual(['music', 'film', 'books']);
    expect(profile.shades[0].lists.songs[0].item.title).toBe('Chaiyya Chaiyya');

    const payloads = toShadePayloads(picks);
    expect(payloads).toEqual([
      { shadeId: 'music', lists: { songs: [{ provider: 'itunes', providerId: '12345' }] } },
      { shadeId: 'film', lists: { films: [{ provider: 'tmdb', providerId: '843' }] } },
      { shadeId: 'books', lists: { books: [{ text: 'Kafka on the Shore' }] } },
    ]);
  });
});
