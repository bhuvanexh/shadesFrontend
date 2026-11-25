import { describe, expect, it } from 'vitest';
import {
  normalizeSocial,
  pronounsError,
  socialError,
  socialIcon,
  socialLabel,
  socialUrl,
  usernameShapeError,
} from './profileRules';

describe('usernameShapeError', () => {
  it('accepts valid names (case-insensitive) and explains invalid ones', () => {
    expect(usernameShapeError('Riya.Reads_22')).toBeNull();
    expect(usernameShapeError('ab')).toMatch(/3–20/);
    expect(usernameShapeError('riya reads')).toMatch(/3–20/);
    expect(usernameShapeError('_riya')).toMatch(/start, end or repeat/);
    expect(usernameShapeError('ri..ya')).toMatch(/start, end or repeat/);
    expect(usernameShapeError('')).toMatch(/Pick/);
  });
});

describe('pronounsError', () => {
  it('allows empty and short custom values, rejects long or odd ones', () => {
    expect(pronounsError('')).toBeNull();
    expect(pronounsError('she/they')).toBeNull();
    expect(pronounsError('x'.repeat(21))).toMatch(/20/);
    expect(pronounsError('<b>')).toMatch(/letters/);
  });
});

describe('socials', () => {
  it('normalises pasted URLs and @handles like the server does', () => {
    expect(normalizeSocial('instagram', '@riya.reads')).toBe('riya.reads');
    expect(normalizeSocial('letterboxd', 'https://letterboxd.com/riyafilms/')).toBe('riyafilms');
    expect(normalizeSocial('x', 'https://twitter.com/riya_x')).toBe('riya_x');
    expect(normalizeSocial('discord', 'Riya.Disc')).toBe('riya.disc');
  });

  it('validates per platform', () => {
    expect(socialError('spotify', 'https://open.spotify.com/user/riya')).toBeNull();
    expect(socialError('spotify', 'https://example.com/user/riya')).toMatch(
      /Spotify or Apple Music/,
    );
    expect(socialError('x', 'this_handle_is_too_long')).toMatch(/X username/);
    expect(socialError('other', '')).toBeNull();
  });

  it('takes Spotify and Apple Music links in the one music field', () => {
    const ok = [
      'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc',
      'https://music.apple.com/profile/riya.listens',
      'https://music.apple.com/in/playlist/late-night/pl.u-abc123',
      'https://music.apple.com/playlist/pl.u-abc123?l=en',
    ];
    ok.forEach((url) => expect(socialError('spotify', url)).toBeNull());
    const bad = [
      'https://music.apple.com/in/album/x/1234',
      'https://music.apple.com/',
      'http://music.apple.com/profile/riya',
      'https://evil.example/music.apple.com/profile/riya',
      'https://open.spotify.com/track/abc',
    ];
    bad.forEach((url) => expect(socialError('spotify', url)).toMatch(/Spotify or Apple Music/));
  });

  it('names and icons the music field by its link', () => {
    const apple = 'https://music.apple.com/profile/riya';
    const spotify = 'https://open.spotify.com/user/riya';
    expect(socialLabel('spotify', apple)).toBe('Apple Music');
    expect(socialLabel('spotify', spotify)).toBe('Spotify');
    expect(socialLabel('spotify', '')).toBe('Spotify');
    expect(socialLabel('instagram', 'riya')).toBe('Instagram');
    expect(socialIcon('spotify', apple)).toBe('applemusic');
    expect(socialIcon('spotify', spotify)).toBe('spotify');
    expect(socialIcon('goodreads', '')).toBe('goodreads');
  });

  it('builds links only where a public profile exists', () => {
    expect(socialUrl('instagram', 'riya.reads')).toBe('https://instagram.com/riya.reads');
    expect(socialUrl('discord', 'riya')).toBeNull();
  });
});
