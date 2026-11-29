import { describe, expect, it } from 'vitest';
import { hasTile, tileBox } from './coverShape';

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
