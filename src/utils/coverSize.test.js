import { describe, expect, it } from 'vitest';
import { coverAt } from './coverSize';

describe('coverAt', () => {
  it('asks TMDb for the next size up', () => {
    const w92 = 'https://image.tmdb.org/t/p/w92/abc.jpg';
    expect(coverAt(w92, 90)).toBe(w92);
    expect(coverAt(w92, 200)).toBe('https://image.tmdb.org/t/p/w342/abc.jpg');
    expect(coverAt(w92, 2000)).toBe('https://image.tmdb.org/t/p/w780/abc.jpg');
  });
  it('knows the other providers', () => {
    expect(coverAt('https://covers.openlibrary.org/b/id/12-S.jpg', 300)).toBe(
      'https://covers.openlibrary.org/b/id/12-L.jpg',
    );
    expect(coverAt('https://is1-ssl.mzstatic.com/image/thumb/a/cover.jpg/300x300bb.jpg', 512)).toBe(
      'https://is1-ssl.mzstatic.com/image/thumb/a/cover.jpg/600x600bb.jpg',
    );
    expect(coverAt('https://coverartarchive.org/release-group/x/front-250', 400)).toBe(
      'https://coverartarchive.org/release-group/x/front-500',
    );
  });
  it('leaves anything else alone', () => {
    expect(coverAt('https://example.com/w92/a.jpg', 500)).toBe('https://example.com/w92/a.jpg');
    expect(coverAt(null, 500)).toBe(null);
  });
});
