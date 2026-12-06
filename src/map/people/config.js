// People mode tiers and caps (spec §7.2, §17). Every threshold lives here so they can be tuned.

export const PEOPLE = Object.freeze({
  // Zoom tiers
  tier1Max: 10.5, // below: taste labels per area
  tier3Min: 13.5, // at or above: close-up pills
  maxZoom: 15, // People mode can't zoom past this
  startZoom: 10, // People mode opens on taste labels (DECISIONS, Phase 4)

  // Clusters (Phase 10): at or above localMin every local area shows (Connaught Place, Saket…).
  // Below it, areas that would collide merge into regions (South Delhi…), and when the biggest
  // regions can't fit, one Delhi NCR label. Tapping a bigger cluster flies in one step.
  levels: {
    localMin: 10,
    tapLocalZoom: 10.2, // tapping a region lands where its local areas show
    tapRegionZoom: 9.9, // tapping Delhi NCR lands where the regions show
    regionLabelHeight: 26, // region / NCR labels are compact: name and count only
  },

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

  // A living globe (Phase 38a): avatars instead of plain dots from faceMin; a few dots twinkle;
  // one speech bubble at a time over someone in view. All pause while the camera moves, in hidden
  // tabs, while a panel is open, and never run with reduced motion.
  faceMin: 11.5,
  faceStack: 3, // avatars on each area's taste label
  twinkleMs: 4000, // calmer since Phase 38b (each glow is composited; off on low-end phones)
  twinkleCount: 3,
  bubbleMs: 6000, // a new bubble this often
  bubbleShowMs: 4300, // how long one stays

  // Flying
  areaZoom: 12, // tapping a taste label flies into the dot cloud
  personZoom: 13.8, // opening someone from a list flies to their pill
});

export const SHADE_ORDER = ['music', 'film', 'books'];
export const SHADE_NOUN = { music: 'music', film: 'film', books: 'book', all: '' };
