import { describe, expect, it } from 'vitest';
import {
  afterGuess,
  alreadyTried,
  isLost,
  isOver,
  isWon,
  newGame,
  shareText,
  statsFrom,
  tileLength,
  untilLabel,
} from './chaarLogic';

const groups = [0, 1, 2, 3].map((level) => ({
  level,
  title: `G${level}`,
  words: ['a', 'b', 'c', 'd'].map((x) => `${x}${level}`),
}));
const right = (game, i) => afterGuess(game, groups[i].words, { result: 'right', group: groups[i] });
const wrong = (game, words = ['a0', 'b0', 'c0', 'a1']) =>
  afterGuess(game, words, { result: 'close' });
const won = (onDay = true) => [0, 1, 2, 3].reduce(right, newGame(onDay));

describe('Chaar', () => {
  it('knows when a game is won, lost or a guess repeats', () => {
    expect(isWon(won())).toBe(true);
    let g = newGame(true);
    for (let i = 0; i < 4; i += 1) g = wrong(g);
    expect(isLost(g)).toBe(true);
    expect(isOver(newGame(true))).toBe(false);
    expect(isOver(undefined)).toBe(false);
    expect(alreadyTried(g, ['a1', 'c0', 'b0', 'a0'])).toBe(true);
    expect(alreadyTried(g, ['a1', 'c0', 'b0', 'b1'])).toBe(false);
  });

  it('writes the result without giving the words away', () => {
    const game = [0, 1, 2, 3].reduce(right, wrong(newGame(true)));
    expect(shareText({ n: 12, game, streak: 3, url: 'https://x.test/chaar' })).toBe(
      [
        'Chaar #12 1/4 galtiyan',
        '☕☕☕🛺',
        '☕☕☕☕',
        '🛺🛺🛺🛺',
        '🪁🪁🪁🪁',
        '🌶️🌶️🌶️🌶️',
        '3 din ka streak',
        'https://x.test/chaar',
      ].join('\n'),
    );
    const lost = { ...[1, 2, 3, 4].reduce((g) => wrong(g), newGame(true)), answers: groups };
    expect(shareText({ n: 2, game: lost, streak: 0, url: 'u' })).toContain('nahi hua\n☕☕☕🛺');
  });

  it('counts a streak only from boards won on their own day', () => {
    const games = { 1: won(), 2: won(), 3: won(false), 4: won(), 5: won() };
    expect(statsFrom(games, 5)).toEqual({ played: 5, won: 5, streak: 2, best: 2 });
    // Today's isn't played yet: yesterday's streak still stands.
    expect(statsFrom(games, 6).streak).toBe(2);
    expect(statsFrom(games, 7).streak).toBe(0);
    expect(statsFrom({}, 1)).toEqual({ played: 0, won: 0, streak: 0, best: 0 });
  });

  it('counts down and fits long tiles', () => {
    const now = Date.parse('2026-12-25T12:00:00Z');
    expect(untilLabel('2026-12-25T18:30:00Z', now)).toBe('6 h 30 min');
    expect(untilLabel('2026-12-25T12:05:00Z', now)).toBe('5 min');
    expect(untilLabel('2026-12-25T12:00:20Z', now)).toBe('20 s');
    expect(untilLabel('2026-12-25T11:00:00Z', now)).toBe('0 s');
    expect(tileLength('6')).toBe(4);
    expect(tileLength('WATERLOGGING')).toBe(12);
    expect(tileLength('BEAUTIFUL WORLD, WHERE ARE YOU')).toBe(10);
  });
});
