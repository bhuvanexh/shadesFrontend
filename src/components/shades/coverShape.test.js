import { describe, expect, it } from 'vitest';
import { initials, tileBox } from './coverShape';

describe('tileBox', () => {
  it('fills the slot for albums and songs', () => {
    expect(tileBox('album', 44)).toEqual({ width: 44, height: 44, round: false });
    expect(tileBox('song', 40)).toEqual({ width: 40, height: 40, round: false });
  });
  it('makes films and books 2:3 posters at full height', () => {
    expect(tileBox('film', 45)).toEqual({ width: 30, height: 45, round: false });
    expect(tileBox('book', 44)).toEqual({ width: 29, height: 44, round: false });
  });
  it('makes people a slightly smaller circle', () => {
    for (const kind of ['artist', 'director', 'author']) {
      expect(tileBox(kind, 40)).toEqual({ width: 36, height: 36, round: true });
    }
  });
  it('treats an unknown kind as a square', () => {
    expect(tileBox(undefined, 40)).toEqual({ width: 40, height: 40, round: false });
  });
});

describe('initials', () => {
  it('takes the first letter of up to two words', () => {
    expect(initials('Seedhe Maut')).toBe('SM');
    expect(initials('Drake')).toBe('D');
    expect(initials('Anurag Singh Kashyap')).toBe('AS');
  });
  it('splits on dots, dashes and ampersands', () => {
    expect(initials('A. R. Rahman')).toBe('AR');
    expect(initials('Shankar–Ehsaan–Loy')).toBe('SE');
    expect(initials('Simon & Garfunkel')).toBe('SG');
  });
  it('upper-cases and keeps other scripts', () => {
    expect(initials('prateek kuhad')).toBe('PK');
    expect(initials('मोहम्मद रफ़ी')).toBe('मर');
  });
  it('falls back to a dot when nothing is usable', () => {
    expect(initials('')).toBe('·');
    expect(initials('!!')).toBe('·');
  });
});
