import { describe, expect, it } from 'vitest';
import { ago, journey, kindLabel, noteParts, releaseBody } from './fireflyLogic';

describe('noteParts', () => {
  it('makes music and video links tappable, others plain', () => {
    expect(noteParts('listen https://youtu.be/abc. now')).toEqual([
      { text: 'listen ' },
      { text: 'https://youtu.be/abc', href: 'https://youtu.be/abc' },
      { text: '. now' },
    ]);
    expect(noteParts('https://www.instagram.com/p/x')[0].href).toBeTruthy();
    expect(noteParts('https://open.spotify.com/track/1')[0].href).toBeTruthy();
    expect(noteParts('free money https://scam.example/win')).toEqual([
      { text: 'free money ' },
      { text: 'https://scam.example/win' },
    ]);
    expect(noteParts('https://youtube.com.evil.io/x')[0].href).toBeUndefined();
  });

  it('keeps plain notes as one part', () => {
    expect(noteParts('just play it loud')).toEqual([{ text: 'just play it loud' }]);
    expect(noteParts('')).toEqual([]);
  });
});

describe('journey and labels', () => {
  it('draws the route, shortening long ones', () => {
    expect(journey('Saket', [{ label: 'Dwarka' }])).toBe('Saket → Dwarka');
    expect(journey('', [])).toBe('');
    const many = ['A', 'B', 'C', 'D', 'E', 'F'].map((label) => ({ label }));
    expect(journey('Start', many)).toBe('Start → … → D → E → F');
  });

  it('names kinds', () => {
    expect(kindLabel('film')).toBe('Film');
    expect(kindLabel('author')).toBe('Author');
  });

  it('says how long ago', () => {
    const now = new Date('2026-12-20T12:00:00Z').getTime();
    expect(ago('2026-12-20T11:59:30Z', now)).toBe('just now');
    expect(ago('2026-12-20T09:00:00Z', now)).toBe('3 h ago');
    expect(ago('2026-12-18T12:00:00Z', now)).toBe('2 days ago');
  });
});

describe('releaseBody', () => {
  const base = {
    kind: 'song',
    pick: null,
    text: ' Kho Gaye ',
    note: ' 2am ',
    sign: 'anon',
    nickname: '',
    areaKey: '',
  };

  it('sends typed text or a catalogue pick', () => {
    expect(releaseBody(base)).toEqual({
      item: { kind: 'song', text: 'Kho Gaye' },
      note: '2am',
      sign: 'anon',
    });
    expect(
      releaseBody({
        ...base,
        pick: { kind: 'film', provider: 'tmdb', providerId: '9' },
        areaKey: 'delhi--saket',
      }),
    ).toEqual({
      item: { kind: 'film', provider: 'tmdb', providerId: '9' },
      note: '2am',
      sign: 'anon',
      areaKey: 'delhi--saket',
    });
  });

  it('adds the nickname only when signing with one', () => {
    expect(releaseBody({ ...base, sign: 'nickname', nickname: ' riya ' }).nickname).toBe('riya');
    expect(releaseBody({ ...base, nickname: 'riya' })).not.toHaveProperty('nickname');
  });
});
