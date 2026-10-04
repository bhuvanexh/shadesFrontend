export const VIBES = [
  { id: 'chill', label: 'Chill', emoji: '😌', shades: ['books', 'walks', 'film_art'] },
  { id: 'loud', label: 'Loud', emoji: '🔊', shades: ['music', 'comedy'] },
  { id: 'hungry', label: 'Hungry', emoji: '🤤', shades: ['food'] },
  { id: 'active', label: 'Sweaty', emoji: '💪', shades: ['move'] },
  { id: 'curious', label: 'Curious', emoji: '🧐', shades: ['tech', 'walks', 'film_art'] },
];
export const VIBE_BY_ID = Object.fromEntries(VIBES.map((v) => [v.id, v]));
