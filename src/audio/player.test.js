import { describe, expect, it } from 'vitest';
import {
  buildPreviewQuery,
  pickBestPreview,
  resolvePreview,
  storeUrlOf,
  trackKeyOf,
} from './player';

describe('Phase 50 audio previews', () => {
  it('builds a clean search query stripping year suffixes from subtitles', () => {
    expect(
      buildPreviewQuery({
        title: 'Chaiyya Chaiyya',
        subtitle: 'Sukhwinder Singh · 1998',
      }),
    ).toBe('Chaiyya Chaiyya Sukhwinder Singh');
  });

  it('picks the song whose title best matches the requested track', () => {
    const hit = pickBestPreview(
      [
        { trackName: 'Random Remix', previewUrl: 'https://cdn.example/1.m4a' },
        { trackName: 'Kabhi Kabhi Aditi', previewUrl: 'https://cdn.example/2.m4a' },
      ],
      'Kabhi Kabhi Aditi',
    );
    expect(hit.previewUrl).toBe('https://cdn.example/2.m4a');
  });

  it('never returns a different song: no match, wrong artist, or a script it can’t read', () => {
    const songs = [
      { trackName: 'Come Through', artistName: 'Umair', previewUrl: 'https://cdn.example/1.m4a' },
      { trackName: 'Nanchaku', artistName: 'Jazzy Nanu', previewUrl: 'https://cdn.example/2.m4a' },
    ];
    expect(pickBestPreview(songs, 'Nanchaku', { artist: 'Seedhe Maut' })).toBeNull();
    expect(pickBestPreview(songs, 'Something Else')).toBeNull();
    expect(pickBestPreview(songs, 'दिल से')).toBeNull();
    expect(pickBestPreview(songs, 'Nanchaku').previewUrl).toBe('https://cdn.example/2.m4a');
    expect(
      pickBestPreview(
        [
          {
            trackName: 'Weird Fishes',
            collectionName: 'In Rainbows',
            artistName: 'Radiohead',
            previewUrl: 'x',
          },
        ],
        'In Rainbows',
        { artist: 'Radiohead', album: true },
      ),
    ).toBeTruthy();
  });

  it('resolves a preview via mocked fetch and upgrades artwork to 600px', async () => {
    const fakeFetch = async () => ({
      ok: true,
      json: async () => ({
        results: [
          {
            trackName: 'Memory Box',
            artistName: 'Peter Cat Recording Co.',
            previewUrl: 'https://audio.example/memory-box.m4a',
            trackViewUrl: 'https://music.apple.com/in/album/memory-box/1?i=2',
            artworkUrl100: 'https://img.example/100x100bb.jpg',
          },
        ],
      }),
    });
    const res = await resolvePreview(
      { title: 'Memory Box', subtitle: 'Peter Cat Recording Co.' },
      { fetchImpl: fakeFetch },
    );
    expect(res).toMatchObject({
      previewUrl: 'https://audio.example/memory-box.m4a',
      storeUrl: 'https://music.apple.com/in/album/memory-box/1?i=2',
      thumbUrl: 'https://img.example/600x600bb.jpg',
    });
  });

  it('links only to Apple’s own pages', () => {
    expect(storeUrlOf('https://music.apple.com/in/album/x/1?i=2')).toMatch(/^https:/);
    for (const bad of [undefined, '', 'javascript:alert(1)', 'https://music.apple.com.evil.io/x'])
      expect(storeUrlOf(bad)).toBeNull();
  });

  it('gives a track a stable key', () => {
    expect(trackKeyOf({ provider: 'itunes', providerId: '999' })).toBe('itunes:999');
  });
});
