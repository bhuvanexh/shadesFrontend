// People mode tiers and caps (spec §7.2, §17). Every threshold lives here so they can be tuned.

export const PEOPLE = Object.freeze({
  // Zoom tiers
  tier1Max: 10.5, // below: taste labels per area
  tier3Min: 13.5, // at or above: close-up pills
  maxZoom: 15, // People mode can't zoom past this
  startZoom: 10, // People mode opens on taste labels (DECISIONS, Phase 4)

  // DOM budgets (spec §17: at most 25 DOM map nodes at any time; tiers 1 and 3 never overlap)
  maxTasteLabels: 20,
  maxPills: 15,

  // Taste labels
  labelCycleMs: 3500,
  labelFadeMs: 260,
  labelBox: { width: 168, height: 46, gap: 8 }, // px, for the greedy collision check
  // Screen bands covered by the top bar + chips and by the HUD: no labels or pills placed there.
  chromeTop: 124,
  chromeBottom: 96,

  // Flying
  areaZoom: 12, // tapping a taste label flies into the dot cloud
  personZoom: 13.8, // opening someone from a list flies to their pill
});

export const SHADE_ORDER = ['music', 'film', 'books'];
export const SHADE_ICON = { music: '♫', film: '◉', books: '❒' };
export const SHADE_NOUN = { music: 'music', film: 'film', books: 'book', all: '' };
