import { describe, expect, it } from 'vitest';
import { MIN_REAL_COVERS, hasTile, previewShelf, tileBox } from './coverShape';

describe('hasTile', () => {
  it('gives works a tile and people none', () => {
    for (const kind of ['album', 'song', 'film', 'book']) expect(hasTile(kind)).toBe(true);
    for (const kind of ['artist', 'director', 'author']) expect(hasTile(kind)).toBe(false);
  });
});

describe('tileBox', () => {
  it('fills the slot for albums and songs', () => {
    expect(tileBox('album', 44)).toEqual({ width: 44, height: 44 });
    expect(tileBox('song', 40)).toEqual({ width: 40, height: 40 });
  });
  it('makes films and books 2:3 posters at full height', () => {
    expect(tileBox('film', 45)).toEqual({ width: 30, height: 45 });
    expect(tileBox('book', 44)).toEqual({ width: 29, height: 44 });
  });
  it('treats an unknown kind as a square', () => {
    expect(tileBox(undefined, 40)).toEqual({ width: 40, height: 40 });
  });
});

describe('previewShelf', () => {
  const pick = (title, kind, cover) => ({ title, kind, cover });
  it('shows nothing when no pick has a cover', () => {
    expect(previewShelf([pick('A', 'song', null), pick('B', 'album', null)])).toEqual({
      tiles: [],
      more: 0,
    });
  });
  it('shows nothing below the floor, even for one real cover', () => {
    expect(MIN_REAL_COVERS).toBe(2);
    expect(previewShelf([pick('A', 'song', 'x.jpg'), pick('B', 'song', null)]).tiles).toEqual([]);
  });
  it('shows only the picks that have covers, in order, once the floor is met', () => {
    const picks = [
      pick('A', 'album', 'a.jpg'),
      pick('B', 'album', null),
      pick('C', 'artist', 'c.jpg'),
      pick('D', 'song', 'd.jpg'),
    ];
    expect(previewShelf(picks).tiles.map((e) => e.title)).toEqual(['A', 'D']);
  });
  it('turns the last slot into "+n" past the maximum', () => {
    const picks = Array.from({ length: 8 }, (_, i) => pick(`T${i}`, 'song', `${i}.jpg`));
    const shelf = previewShelf(picks, { max: 5 });
    expect(shelf.tiles).toHaveLength(4);
    expect(shelf.more).toBe(4);
  });
  it('fills exactly max with no "+n"', () => {
    const picks = Array.from({ length: 5 }, (_, i) => pick(`T${i}`, 'film', `${i}.jpg`));
    expect(previewShelf(picks, { max: 5 })).toMatchObject({ more: 0 });
  });
});
