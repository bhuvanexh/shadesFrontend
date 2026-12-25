// The parts of the screen the map's own buttons cover (Phase 55). A label that would sit under them
// is left out: it can't be read or tapped there, and its dot stays on the map.
// Pixels; kept in step with .shell-top, .map-globe-btn, .map-locate and .events-dock.

const RIGHT_BUTTONS = { width: 66, top: 108 };

export const mapChrome = ({ width, height, mode }) => [
  { x1: 0, x2: width, y1: 0, y2: 62 }, // top bar
  // The round buttons on the right: two of them, or three on the People globe.
  {
    x1: width - RIGHT_BUTTONS.width,
    x2: width,
    y1: RIGHT_BUTTONS.top,
    y2: mode === 'people' ? 274 : 232,
  },
  ...(mode === 'events'
    ? [
        // Dice, count and Catalogue.
        {
          x1: width / 2 - Math.min(264, width / 2),
          x2: width / 2 + Math.min(264, width / 2),
          y1: height - 96,
          y2: height,
        },
      ]
    : []),
];

/** Does a box touch any of them? */
export const isUnder = (box, areas) =>
  areas.some((a) => box.x1 < a.x2 && a.x1 < box.x2 && box.y1 < a.y2 && a.y1 < box.y2);
