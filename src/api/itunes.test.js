import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_PER_MINUTE,
  __resetItunes,
  appleMusicUrl,
  itemFromApple,
  itunesReady,
  searchItunes,
} from './itunes';

const SONG = {
  wrapperType: 'track',
  kind: 'song',
  trackId: 1406109863,
  trackName: "God's Plan",
  artistName: 'Drake',
  releaseDate: '2018-01-19T08:00:00Z',
  artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/a/100x100bb.jpg',
};
const ok = (results) => vi.fn(async () => ({ ok: true, json: async () => ({ results }) }));

beforeEach(() => __resetItunes());

describe('itemFromApple', () => {
  it('maps songs, albums (no " - Single") and artists to the picker shape', () => {
    expect(itemFromApple(SONG)).toEqual({
      kind: 'song',
      provider: 'itunes',
      providerId: '1406109863',
      title: "God's Plan",
      subtitle: 'Drake · 2018',
      year: 2018,
      thumbUrl: 'https://is1-ssl.mzstatic.com/image/thumb/a/300x300bb.jpg',
      verified: true,
    });
    expect(
      itemFromApple({
        wrapperType: 'collection',
        collectionId: 2,
        collectionName: 'Signs - Single',
        artistName: 'Drake',
      }).title,
    ).toBe('Signs');
    expect(
      itemFromApple({ wrapperType: 'artist', artistId: 3, artistName: 'Drake' }).thumbUrl,
    ).toBeNull();
    expect(itemFromApple({ wrapperType: 'track', kind: 'music-video' })).toBeNull();
  });

  it('links back to Apple Music', () => {
    expect(appleMusicUrl({ provider: 'itunes', kind: 'song', providerId: '1' })).toBe(
      'https://music.apple.com/in/song/1',
    );
    expect(appleMusicUrl({ provider: 'musicbrainz', kind: 'song', providerId: 'x' })).toBeNull();
  });
});

describe('searchItunes', () => {
  it('asks the India store, drops repeats, and remembers answers', async () => {
    const fetchImpl = ok([SONG, SONG]);
    const first = await searchItunes('song', 'gods plan', { fetchImpl });
    expect(first).toHaveLength(1);
    expect(fetchImpl.mock.calls[0][0]).toContain('country=IN');
    expect(fetchImpl.mock.calls[0][0]).toContain('entity=song');
    await searchItunes('song', 'GODS PLAN', { fetchImpl });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('rests for a minute after a refusal, so the picker falls back', async () => {
    const refused = vi.fn(async () => ({ ok: false, status: 403 }));
    await expect(searchItunes('song', 'a b', { fetchImpl: refused })).rejects.toMatchObject({
      code: 'ITUNES_UNAVAILABLE',
    });
    const fetchImpl = ok([SONG]);
    await expect(searchItunes('song', 'other', { fetchImpl })).rejects.toMatchObject({
      code: 'ITUNES_UNAVAILABLE',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it(`never makes more than ${MAX_PER_MINUTE} calls a minute`, async () => {
    const fetchImpl = ok([]);
    for (let i = 0; i < MAX_PER_MINUTE; i += 1) {
      await searchItunes('song', `query ${i}`, { fetchImpl });
    }
    expect(itunesReady()).toBe(false);
    await expect(searchItunes('song', 'one more', { fetchImpl })).rejects.toMatchObject({
      code: 'ITUNES_BUSY',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(MAX_PER_MINUTE);
  });

  it('shares one request between identical searches in flight', async () => {
    const fetchImpl = ok([SONG]);
    await Promise.all([
      searchItunes('song', 'gods', { fetchImpl }),
      searchItunes('song', 'gods', { fetchImpl }),
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
