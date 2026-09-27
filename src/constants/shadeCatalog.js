// The eight v2 shades (PRODUCT.md §2.1). One list, used for both events and people.
//
// This is DATA, not logic: adding a ninth shade must be an entry here, never a new
// conditional somewhere. Never hardcode a shade id in a conditional outside this file.
//
// Not to be confused with src/shades/registry.js — that still holds the FIVE v1 shades
// and their fill forms, and drives the people-side flows until Phase 5 reconciles the two.

export const SHADES = [
  { id: 'music', name: 'Music', emoji: '🎸', color: '#b9a8ff' },
  { id: 'comedy', name: 'Comedy', emoji: '🎤', color: '#ffb08a' },
  { id: 'film_art', name: 'Film & Art', emoji: '🎨', color: '#ff9ccb' },
  { id: 'books', name: 'Books', emoji: '📚', color: '#9fe0d6' },
  { id: 'food', name: 'Food', emoji: '🍜', color: '#ffe08a' },
  { id: 'move', name: 'Move', emoji: '🏃', color: '#8ee8b0' },
  { id: 'tech', name: 'Tech', emoji: '💻', color: '#8fdcff' },
  { id: 'walks', name: 'Walks', emoji: '🏛️', color: '#e8c9a0' },
];

export const SHADE_IDS = SHADES.map((s) => s.id);

export const SHADE_BY_ID = SHADES.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

/** The "no filter" chip. Not a shade — kept here so chips render from one list. */
export const EVERYTHING = { id: 'all', name: 'Everything', emoji: '🎉', color: '#ffd166' };

/** Safe lookup: an unknown id falls back to EVERYTHING rather than throwing. */
export const shadeOf = (id) => SHADE_BY_ID[id] || EVERYTHING;

export default SHADES;
