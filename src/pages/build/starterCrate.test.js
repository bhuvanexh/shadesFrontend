import { describe, expect, it } from 'vitest';
import {
  STARTER_DECKS,
  buildPreviewProfile,
  toShadePayloads,
  toggleCratePick,
} from './starterCrate';

describe('Phase 50 15-second crate-digging room builder helpers', () => {
  it('adds, deduplicates and enforces max 5 items per shade', () => {
    let picks = [];
    for (let i = 0; i < 5; i += 1) {
      const r = toggleCratePick(picks, STARTER_DECKS.film[i]);
      expect(r.status).toBe('added');
      picks = r.picks;
    }
    const sixth = toggleCratePick(picks, STARTER_DECKS.film[5]);
    expect(sixth.status).toBe('shade_full');

    const removed = toggleCratePick(picks, STARTER_DECKS.film[0]);
    expect(removed.status).toBe('removed');
    expect(removed.picks).toHaveLength(4);
  });

  it('builds a Room3D-compatible preview profile and clean save payloads', () => {
    const picks = [
      { ...STARTER_DECKS.music[0], provider: 'itunes', providerId: '12345', thumbUrl: 'https://img/1.jpg' },
      STARTER_DECKS.film[0],
      STARTER_DECKS.books[0],
    ];
    const profile = buildPreviewProfile(picks, { username: 'kabir', roomSkin: 'chungking' });
    expect(profile.roomSkin).toBe('chungking');
    expect(profile.unlockedShades).toEqual(['music', 'film', 'books']);
    expect(profile.shades[0].lists.songs[0].item.title).toBe('Chaiyya Chaiyya');

    const payloads = toShadePayloads(picks);
    expect(payloads).toEqual([
      { shadeId: 'music', lists: { songs: [{ provider: 'itunes', providerId: '12345' }] } },
      { shadeId: 'film', lists: { films: [{ text: 'In the Mood for Love' }] } },
      { shadeId: 'books', lists: { books: [{ text: 'Kafka on the Shore' }] } },
    ]);
  });
});
