import { describe, expect, it } from 'vitest';
import {
  normalizeSocial,
  pronounsError,
  socialError,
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
    expect(socialError('spotify', 'https://example.com/user/riya')).toMatch(/Spotify link/);
    expect(socialError('x', 'this_handle_is_too_long')).toMatch(/X handle/);
    expect(socialError('other', '')).toBeNull();
  });

  it('builds links only where a public profile exists', () => {
    expect(socialUrl('instagram', 'riya.reads')).toBe('https://instagram.com/riya.reads');
    expect(socialUrl('discord', 'riya')).toBeNull();
  });
});
