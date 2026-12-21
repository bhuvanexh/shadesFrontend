/** Stable, inset positions; capture count and sorting never move an existing point. */
export const starPoint = (id) => {
  let h = 2166136261;
  for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const x = 10 + (h % 8000) / 100;
  const size = 5 + (h % 5);
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  return { x, y: 10 + (h % 7600) / 100, size };
};

/** Join each star to its closest earlier neighbour, avoiding the old criss-cross scribble. */
export const starLinks = (points) =>
  points.slice(1).map((point, i) => {
    let nearest = 0,
      distance = Infinity;
    for (let j = 0; j <= i; j++) {
      const d = (point.x - points[j].x) ** 2 + (point.y - points[j].y) ** 2;
      if (d < distance) {
        distance = d;
        nearest = j;
      }
    }
    return [nearest, i + 1];
  });
