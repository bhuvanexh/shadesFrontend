// The cat's day (Phase 54). It mostly sleeps on the bed; now and then it hops down, wanders round the
// rug, sits for a while and goes back. Pure: `catAt(trip, seconds)` says where it is and how it stands,
// so the engine only has to pose it. Metres, on the same floor as furniture.js.

export const BED = { x: -0.99, y: 0.592, z: 1.43, heading: 0.663 };
const EDGE = [-0.8, 0.86]; // where it steps off (and back on to) the bed
const EDGE_Y = 0.545;
const LAND = [-0.36, 0.72];
export const PACE = 0.34; // metres a second: a stroll
const HOP = 0.55; // seconds in the air

/** Things on the floor it walks round: [centre x, centre z, radius]. */
export const OBSTACLES = Object.freeze([
  [0.52, 0.62, 0.36], // the carrom board
  [1.16, 1.02, 0.26],
  [0.18, 1.34, 0.24], // the cushions
  [-0.32, 1.33, 0.18], // the stool
  [0.5, -0.62, 0.28], // the chair
  [1.42, -0.5, 0.2], // the plant
]);

const TRIPS = [
  // Once round the rug, with a sit in the moonlight.
  [
    { walk: [LAND, [-0.12, 0.22], [0.35, -0.02], [0.95, 0.06], [1.16, 0.3]] },
    { sit: 4.5, face: 0.75 },
    {
      walk: [
        [1.16, 0.3],
        [1.5, 0.62],
        [1.56, 1.1],
        [1.25, 1.5],
        [0.74, 1.36],
        [0.4, 1.06],
        [0, 0.94],
        LAND,
      ],
    },
  ],
  // Straight on to the carrom board, as cats do.
  [
    { walk: [LAND, [-0.14, 0.3], [0.1, 0.06], [0.42, 0.04]] },
    {
      hop: [
        [0.42, 0.04],
        [0.5, 0.56],
      ],
      from: 0,
      to: 0.18,
    },
    { sit: 6, face: 0.6, y: 0.18, at: [0.5, 0.56] },
    {
      hop: [
        [0.5, 0.56],
        [0.02, 0.44],
      ],
      from: 0.18,
      to: 0,
    },
    { walk: [[0.02, 0.44], [-0.16, 0.6], LAND] },
  ],
  // To the crate for a sniff, and back.
  [
    { walk: [LAND, [-0.3, 0.2], [-0.42, -0.3], [-0.62, -0.62]] },
    { sit: 3.5, face: -2.4 },
    { walk: [[-0.62, -0.62], [-0.3, -0.36], [-0.12, 0.1], [-0.2, 0.48], LAND] },
  ],
];

/** A smooth line through points, as many short steps: [{ x, z, at }], `at` in metres from the start. */
const line = (points) => {
  const out = [];
  const p = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  let at = 0;
  for (let i = 0; i < points.length - 1; i += 1)
    for (let s = 0; s < 16; s += 1) {
      const t = s / 16;
      const mix = (k) => {
        const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
        return (
          0.5 *
          (2 * b +
            (c - a) * t +
            (2 * a - 5 * b + 4 * c - d) * t * t +
            (3 * b - a - 3 * c + d) * t ** 3)
        );
      };
      out.push({ x: mix(0), z: mix(1) });
    }
  const [x, z] = points.at(-1);
  out.push({ x, z });
  out.forEach((q, i) => {
    if (i) at += Math.hypot(q.x - out[i - 1].x, q.z - out[i - 1].z);
    q.at = at;
  });
  return out;
};
/** The way it faces going from a to b (0 looks along +x, turning towards −z). */
const facing = (a, b) => Math.atan2(-(b.z - a.z), b.x - a.x);
const along = (steps, metres) => {
  let i = steps.findIndex((s) => s.at >= metres);
  if (i < 0) i = steps.length - 1;
  if (i === 0) i = 1;
  const [a, b] = [steps[i - 1], steps[i]];
  const t = b.at === a.at ? 1 : Math.min(1, (metres - a.at) / (b.at - a.at));
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: facing(a, b) };
};

/** Which outings suit the room: the second one hops on to the carrom board, so it needs one. */
export const outingsFor = (rugTaken) => (rugTaken ? [0, 2] : [0, 1, 2]);

/** One outing, ready to play: { parts: [{ start, length, … }], length } in seconds. */
export const planTrip = (n = 0) => {
  const bedWalk = [[BED.x, BED.z], [-0.9, 1.12], EDGE];
  const list = [
    { rise: 0.6 },
    { walk: bedWalk, y: [BED.y, EDGE_Y] },
    { hop: [EDGE, LAND], from: EDGE_Y, to: 0 },
    ...TRIPS[((n % TRIPS.length) + TRIPS.length) % TRIPS.length],
    { hop: [LAND, EDGE], from: 0, to: EDGE_Y },
    { walk: [...bedWalk].reverse(), y: [EDGE_Y, BED.y] },
    { settle: 0.6 },
  ];
  let start = 0;
  let last = { x: BED.x, z: BED.z };
  const parts = list.map((part) => {
    const p = { ...part, start };
    if (part.walk) {
      p.steps = line(part.walk);
      p.length = p.steps.at(-1).at / PACE;
      last = p.steps.at(-1);
    } else if (part.hop) {
      p.length = HOP;
      last = { x: part.hop[1][0], z: part.hop[1][1] };
    } else {
      p.length = part.sit || part.rise || part.settle;
      p.spot = last;
    }
    start += p.length;
    return p;
  });
  return { parts, length: start };
};

const ease = (t) => t * t * (3 - 2 * t);

/**
 * Where the cat is `t` seconds into a trip:
 * { x, y, z, heading, sit: 0–1, air: 0–1, stride: metres walked, up: 0–1 (0 = still curled) }.
 */
export const catAt = (trip, t) => {
  const part = trip.parts.find((p) => t < p.start + p.length) || trip.parts.at(-1);
  const u = Math.max(0, Math.min(1, (t - part.start) / part.length));
  const base = { y: 0, sit: 0, air: 0, stride: 0, up: 1 };
  if (part.walk) {
    const metres = u * part.steps.at(-1).at;
    const y = part.y ? part.y[0] + (part.y[1] - part.y[0]) * u : 0;
    return { ...base, ...along(part.steps, metres), y, stride: metres };
  }
  if (part.hop) {
    const [[x0, z0], [x1, z1]] = part.hop;
    return {
      ...base,
      x: x0 + (x1 - x0) * u,
      z: z0 + (z1 - z0) * u,
      y: part.from + (part.to - part.from) * ease(u) + Math.sin(u * Math.PI) * 0.13,
      heading: facing({ x: x0, z: z0 }, { x: x1, z: z1 }),
      air: Math.sin(u * Math.PI),
    };
  }
  if (part.sit) {
    const s = Math.min(1, (u * part.length) / 0.45, ((1 - u) * part.length) / 0.45);
    return {
      ...base,
      x: part.spot.x,
      z: part.spot.z,
      y: part.y || 0,
      heading: part.face,
      sit: ease(s),
    };
  }
  return {
    ...base,
    x: BED.x,
    z: BED.z,
    y: BED.y,
    // It gets up facing the edge of the bed, and lies down the way it came.
    heading: part.rise ? 1.25 : -1.9,
    up: ease(part.rise ? u : 1 - u),
  };
};

/** How long it naps before the next outing, in seconds: 14 to 28, and only 5 the first time. */
export const napLength = (n, random = Math.random) => (n === 0 ? 5 : 14 + random() * 14);

/** Turns `from` towards `to` the short way round, by at most `max` radians. */
export const turnTowards = (from, to, max) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-max, Math.min(max, d));
};
