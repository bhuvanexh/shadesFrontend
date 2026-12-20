// Rewind visuals (Phase 44): pure helpers for the scenes. Unit-tested.

// Delhi Metro line colours (approximate, for drawing only).
export const METRO_COLORS = Object.freeze({
  red: '#e2242c',
  yellow: '#ffcb05',
  blue: '#1f6fd1',
  green: '#2e9b49',
  violet: '#7b3fa0',
  pink: '#f067a6',
  magenta: '#c2185b',
  grey: '#8d959e',
  orange: '#f58220',
  aqua: '#00b5c8',
});

/** Stations spread along a 320-wide map, 20 from each end. */
export const stationLayout = (names = []) => {
  const n = names.length;
  return names.map((name, i) => ({
    name,
    x: n === 1 ? 160 : Math.round(20 + (280 * i) / (n - 1)),
  }));
};

const inr = new Intl.NumberFormat('en-IN');
/** A ticker value in Indian grouping: whole numbers when the target is whole. */
export const tickerText = (v, to) =>
  Number.isInteger(to) ? inr.format(Math.round(v)) : inr.format(Math.round(v * 10) / 10);

/** How music played that year: cassettes, CDs, then phones. */
export const eraOf = (year) => (year < 2003 ? 'cassette' : year < 2013 ? 'cd' : 'phone');

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** "1998-12-03" → { month: 'DEC', day: 3, year: 1998 } (a month or a year alone still works). */
export const calendarParts = (date) => {
  const [y, m, d] = String(date || '')
    .split('-')
    .map(Number);
  return { year: y || '', month: m ? MONTHS[m - 1] : '', day: d || 1 };
};

/** Nine tiles of a video call: initials, with "You" in the middle. */
export const initialsGrid = (seed = '') => {
  const pool = ['AK', 'RS', 'PM', 'NJ', 'You', 'TS', 'MK', 'DV', 'SB', 'AG', 'RK', 'VP'];
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; i < 9; i += 1) out.push(i === 4 ? 'You' : pool[(h + i * 5) % pool.length]);
  return out.map((t, i) => (i !== 4 && t === 'You' ? 'AS' : t));
};

// Scenes that draw their own picture (a cover or the photo) vs scenes a photo is pinned to.
const PICTURE_SCENES = new Set(['poster', 'record', 'book', 'sticker', 'remember']);
export const usesPhoto = (template) => !PICTURE_SCENES.has(template);
