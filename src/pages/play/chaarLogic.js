// Chaar on this device (Phase 55, spec §7.8): your guesses, streak and the text you share. Pure helpers;
// the board and the grading come from the server.

export const LEVELS = Object.freeze([
  { id: 'chai', emoji: '☕', name: 'Chai' },
  { id: 'auto', emoji: '🛺', name: 'Auto' },
  { id: 'patang', emoji: '🪁', name: 'Patang' },
  { id: 'mirch', emoji: '🌶️', name: 'Mirch' },
]);
export const LIVES = 4;
const KEY = 'shades_chaar_v1';

/** A game: { guesses: [{ words, result }], groups: solved [{ level, title, words }], answers, onDay } */
export const newGame = (onDay) => ({ guesses: [], groups: [], answers: null, onDay });
export const mistakesOf = (game) => game.guesses.filter((g) => g.result !== 'right').length;
export const isWon = (game) => game.groups.length === 4;
export const isLost = (game) => mistakesOf(game) >= LIVES;
export const isOver = (game) => Boolean(game) && (isWon(game) || isLost(game));

const sameFour = (a, b) => a.length === b.length && a.every((w) => b.includes(w));
export const alreadyTried = (game, words) => game.guesses.some((g) => sameFour(g.words, words));

/** The game after a graded guess. */
export const afterGuess = (game, words, { result, group }) => ({
  ...game,
  guesses: [...game.guesses, { words, result }],
  groups: result === 'right' ? [...game.groups, group] : game.groups,
});

/** Each guess as four levels, for the emoji rows. Needs every group (after the game). */
export const rowsFor = (game) => {
  const groups = isWon(game) ? game.groups : game.answers || game.groups;
  const levelOf = new Map(groups.flatMap((g) => g.words.map((w) => [w, g.level])));
  return game.guesses.map((g) => g.words.map((w) => levelOf.get(w) ?? 0));
};

export const verdictFor = (game) => {
  if (!isWon(game)) return 'Kal phir milte hain';
  return ['Full marks, boss', 'Bahut badhiya', 'Solid', 'Bas bas, bach gaye'][mistakesOf(game)];
};

/** What goes into the group chat. */
export const shareText = ({ n, game, streak, url }) =>
  [
    `Chaar #${n} ${isWon(game) ? `${mistakesOf(game)}/${LIVES} galtiyan` : 'nahi hua'}`,
    ...rowsFor(game).map((row) => row.map((l) => LEVELS[l].emoji).join('')),
    ...(streak > 1 ? [`${streak} din ka streak`] : []),
    url,
  ].join('\n');

/** games: { [n]: game }. A streak is boards won on their own day, up to today or yesterday. */
export const statsFrom = (games, today) => {
  const finished = Object.entries(games).filter(([, g]) => isOver(g));
  const won = new Set(finished.filter(([, g]) => isWon(g) && g.onDay).map(([n]) => Number(n)));
  let best = 0;
  for (const n of won) {
    if (won.has(n - 1)) continue;
    let run = 1;
    while (won.has(n + run)) run += 1;
    best = Math.max(best, run);
  }
  let streak = 0;
  for (let n = won.has(today) ? today : today - 1; won.has(n); n -= 1) streak += 1;
  return {
    played: finished.length,
    won: finished.filter(([, g]) => isWon(g)).length,
    streak,
    best,
  };
};

export const loadGames = () => {
  try {
    const games = JSON.parse(window.localStorage.getItem(KEY)) || {};
    return Object.fromEntries(
      Object.entries(games).filter(([, g]) => Array.isArray(g?.guesses) && Array.isArray(g.groups)),
    );
  } catch {
    return {};
  }
};
export const saveGame = (n, game) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...loadGames(), [n]: game }));
  } catch {
    /* private mode: the game still plays, it just isn't remembered */
  }
};

/** '7 h 04 min' until an ISO time; seconds in the last minute. */
export const untilLabel = (iso, now) => {
  const s = Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 1000));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return h ? `${h} h ${m} min` : `${m} min`;
};

/** Letters the tile has to fit on one line: the longest word, or a third of a long title. */
export const tileLength = (text) =>
  Math.max(4, Math.ceil([...text].length / 3.2), ...text.split(/\s+/).map((w) => [...w].length));
