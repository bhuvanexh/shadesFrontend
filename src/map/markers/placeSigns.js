// Which event signs stand on the map right now. Pure; signs.js draws them.

const overlaps = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

/**
 * One sign never covers another (Phase 56): `candidates` come most important first, each with the
 * `box` it would take on screen; one without room waits as its amber dot. Count pills always show: they
 * have no dot to stand in for them, and Mapbox already keeps them apart.
 */
export const placeSigns = (candidates, max) => {
  const placed = [];
  for (const sign of candidates) {
    if (placed.length >= max) break;
    if (sign.props.cluster || !placed.some((other) => overlaps(sign.box, other.box)))
      placed.push(sign);
  }
  return placed;
};

export default placeSigns;
