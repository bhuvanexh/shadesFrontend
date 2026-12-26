import { ConeGeometry, PlaneGeometry, SphereGeometry } from 'three';
import { HALF as S } from './contents';

// The things a person's taste brings into their room (Phase 55): simple shapes in metres, our own
// designs. Each is built around the floor (or shelf, or hook) at 0, 0, 0 with its front towards +z.
// roomTaste.js decides which ones a room gets.

const WOOD = { cell: 'wood' };
const SHINE = { bin: 'shine' };
const LIT = { bin: 'lit' };
const CREAM = '#f6ead9';
const INK = '#1f1a2a';
const BRASS = '#d9a450';
const STEEL = '#cfd5e2';
const FLAT = [Math.PI / 2, 0, 0];
const SIDE = [0, 0, Math.PI / 2];
const lay = [-Math.PI / 2, 0, 0];

/** Where each slot is: x, y, z, and which way the thing faces. */
export const SLOT_AT = Object.freeze({
  rug: [0.52, 0.026, 0.62, 12],
  corner: [-0.42, 0, -1.1, 38],
  side: [1.5, 0, 0.13, 38],
  shelf: [-0.86, 2.35, -S + 0.17, 14],
  hang: [1.42, 2.62, -S + 0.26, 0],
});
/** What a tap on each slot can land on: centre and size. */
const SLOT_BOX = {
  rug: [
    [0.52, 0.16, 0.62],
    [0.66, 0.34, 0.66],
  ],
  corner: [
    [-0.42, 0.6, -1.1],
    [0.36, 1.25, 0.36],
  ],
  side: [
    [1.5, 0.45, 0.13],
    [0.46, 0.95, 0.46],
  ],
  shelf: [
    [-0.86, 2.55, -S + 0.17],
    [0.42, 0.44, 0.34],
  ],
  hang: [
    [1.42, 2.42, -S + 0.26],
    [0.42, 0.6, 0.42],
  ],
};
export const objectBox = (slot) => SLOT_BOX[slot];

const blob = (k, w, d) =>
  k.add(new PlaneGeometry(w * 1.5, d * 1.5), '#fff', 0, 0.007, 0, {
    bin: 'soft',
    cell: 'full',
    r: lay,
  });

/** The low table most rug things stand on. */
const table = (k, w = 0.6, d = 0.46, y = 0.14) => {
  blob(k, w, d);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      k.tube(0.02, 0.015, y, '#5a2f1a', x * (w / 2 - 0.06), y / 2, z * (d / 2 - 0.06), { seg: 8 });
  k.box(w, 0.035, d, '#fff', 0, y, 0, 0.012, WOOD);
  return y + 0.018;
};

/** Three legs that meet at height `y`. */
const tripod = (k, y, spread = 0.2, colour = INK) => {
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const lean = Math.atan2(spread, y);
    k.piece(
      0,
      0,
      0,
      (a * 180) / Math.PI,
      () =>
        k.tube(0.011, 0.009, Math.hypot(y, spread), colour, 0, y / 2, spread / 2, {
          r: [-lean, 0, 0],
          seg: 8,
          ...SHINE,
        }),
      { still: true },
    );
  }
};

const electric = (k, x, z, colour) => {
  k.ball(0.13, colour, x, 0.22, z, [1.05, 0.9, 0.22], SHINE);
  k.ball(0.1, colour, x, 0.36, z, [1.05, 0.9, 0.26], SHINE);
  k.ball(0.03, CREAM, x + 0.05, 0.3, z + 0.025, [1.4, 2, 0.2], { seg: 8 });
  k.box(0.042, 0.56, 0.022, '#5a2f1a', x, 0.7, z, 0.006);
  k.box(0.062, 0.12, 0.018, colour, x + 0.008, 1.03, z, 0.008, SHINE);
  for (const y of [0.24, 0.31]) k.box(0.075, 0.018, 0.012, INK, x, y, z + 0.034, 0.004);
};

const SHAPES = {
  harmonium: (k) => {
    blob(k, 0.62, 0.42);
    k.box(0.6, 0.17, 0.3, '#fff', 0, 0.095, 0, 0.02, WOOD);
    k.box(0.62, 0.02, 0.32, '#5a2f1a', 0, 0.015, 0, 0.006);
    // bellows, half open at the back
    for (let i = 0; i < 6; i += 1)
      k.box(
        0.56,
        0.2 + i * 0.012,
        0.014,
        i % 2 ? '#8f2435' : '#c43d4f',
        0,
        0.12 + i * 0.006,
        -0.17 - i * 0.02,
        0.004,
        {
          r: [-0.05 * i, 0, 0],
        },
      );
    k.box(0.57, 0.24, 0.02, '#fff', 0, 0.16, -0.31, 0.008, { r: [-0.32, 0, 0], ...WOOD });
    k.box(0.52, 0.018, 0.12, CREAM, 0, 0.186, 0.075, 0.004);
    for (let i = 0; i < 20; i += 1)
      if (![2, 6, 9, 13, 16].includes(i))
        k.box(0.013, 0.018, 0.07, INK, -0.245 + i * 0.0258, 0.2, 0.05, 0.003);
    for (let i = 0; i < 7; i += 1)
      k.tube(0.01, 0.01, 0.045, BRASS, -0.21 + i * 0.07, 0.13, 0.165, {
        r: FLAT,
        seg: 10,
        ...SHINE,
      });
    k.box(0.5, 0.012, 0.07, BRASS, 0, 0.186, -0.055, 0.004, SHINE);
  },
  tabla: (k) => {
    blob(k, 0.6, 0.36);
    const drum = (x, rTop, rBottom, h, colour, ring, tilt, shine) => {
      k.ring(rBottom * 1.15, 0.034, ring, x, 0.034, 0, { r: FLAT });
      k.piece(
        x,
        0.05,
        0,
        0,
        () => {
          const r = [tilt, 0, 0];
          k.tube(rTop, rBottom, h, colour, 0, h / 2, 0, { seg: 26, r, ...(shine ? SHINE : {}) });
          const [y, z] = [h / 2 + (Math.cos(tilt) * h) / 2, (Math.sin(tilt) * h) / 2];
          k.tube(rTop * 1.03, rTop * 1.03, 0.022, '#8a5a35', 0, y - 0.006, z, { seg: 26, r });
          k.tube(rTop * 0.94, rTop * 0.94, 0.024, CREAM, 0, y, z, { seg: 26, r });
          k.tube(rTop * 0.42, rTop * 0.42, 0.028, INK, shine ? 0.03 : 0, y + 0.001, z, {
            seg: 20,
            r,
          });
          for (let i = 0; i < 12; i += 1) {
            const a = (i / 12) * Math.PI * 2;
            k.tube(
              0.0045,
              0.0045,
              h * 0.94,
              '#e3c096',
              Math.cos(a) * (rTop + rBottom) * 0.508,
              h / 2,
              Math.sin(a) * (rTop + rBottom) * 0.508,
              { seg: 5, r },
            );
          }
        },
        { still: true },
      );
    };
    drum(-0.15, 0.092, 0.115, 0.23, '#6b3a20', '#d9366f', 0.1, false);
    drum(0.16, 0.13, 0.085, 0.2, '#c47a45', '#2f8f8f', 0.12, true);
    k.tube(0.015, 0.012, 0.09, STEEL, 0.0, 0.02, 0.2, { r: SIDE, seg: 8, ...SHINE }); // the tuning hammer
    k.box(0.05, 0.03, 0.03, STEEL, 0.05, 0.02, 0.2, 0.006, SHINE);
  },
  decks: (k) => {
    const y = table(k, 0.84, 0.44);
    k.box(0.8, 0.05, 0.36, INK, 0, y + 0.025, 0, 0.012, SHINE);
    for (const [x, label, spin] of [
      [-0.26, '#7be0e8', -0.9],
      [0.26, '#ff5fa8', -0.5],
    ]) {
      k.tube(0.135, 0.135, 0.014, STEEL, x, y + 0.056, 0.005, { seg: 34, ...SHINE });
      k.tube(0.128, 0.128, 0.012, '#100d16', x, y + 0.066, 0.005, { seg: 34, ...SHINE });
      k.tube(0.045, 0.045, 0.012, label, x, y + 0.069, 0.005, { seg: 22, ...LIT });
      k.box(0.012, 0.012, 0.17, STEEL, x + 0.12, y + 0.085, -0.05, 0.003, {
        r: [0, spin * 0.4, 0],
        ...SHINE,
      });
    }
    k.box(0.17, 0.03, 0.34, '#3a3446', 0, y + 0.062, 0, 0.008);
    for (let i = 0; i < 9; i += 1)
      k.tube(
        0.012,
        0.014,
        0.016,
        ['#7be0e8', '#c9f27b', '#ff5fa8'][i % 3],
        -0.05 + (i % 3) * 0.05,
        y + 0.086,
        -0.12 + Math.floor(i / 3) * 0.055,
        { seg: 10, ...(i % 2 ? LIT : {}) },
      );
    for (const x of [-0.035, 0.035]) k.box(0.02, 0.014, 0.03, CREAM, x, y + 0.084, 0.09, 0.003);
    // headphones, left on the corner
    k.ring(0.075, 0.011, INK, 0.3, y + 0.1, 0.13, { arc: Math.PI, r: [-1.15, 0, 0.3] });
    for (const x of [0.23, 0.37])
      k.tube(0.034, 0.034, 0.026, '#ff5fa8', x, y + 0.078, 0.15, { r: [1.2, 0, 0.6], seg: 14 });
  },
  chess: (k) => {
    const y = table(k, 0.52, 0.52);
    k.box(0.47, 0.022, 0.47, '#5a2f1a', 0, y + 0.01, 0, 0.004);
    const q = 0.052;
    for (let i = 0; i < 64; i += 1) {
      const [c, r] = [i % 8, Math.floor(i / 8)];
      k.box(
        q,
        0.004,
        q,
        (c + r) % 2 ? '#8a5230' : '#f1d9ae',
        (c - 3.5) * q,
        y + 0.022,
        (r - 3.5) * q,
        0.001,
      );
    }
    const man = (c, r, colour, tall) => {
      const [x, z] = [(c - 3.5) * q, (r - 3.5) * q];
      k.tube(0.007, 0.018, tall, colour, x, y + 0.024 + tall / 2, z, { seg: 10 });
      k.ball(
        tall > 0.05 ? 0.014 : 0.011,
        colour,
        x,
        y + 0.03 + tall,
        z,
        [1, tall > 0.07 ? 1.6 : 1, 1],
        { seg: 8 },
      );
    };
    for (const [c, r, tall] of [
      [0, 7, 0.05],
      [2, 7, 0.06],
      [4, 6, 0.08],
      [6, 7, 0.09],
      [0, 6, 0.035],
      [1, 6, 0.035],
      [3, 4, 0.035],
      [5, 5, 0.035],
      [6, 6, 0.035],
      [7, 6, 0.035],
    ])
      man(c, r, CREAM, tall);
    for (const [c, r, tall] of [
      [0, 0, 0.05],
      [3, 0, 0.08],
      [4, 0, 0.09],
      [5, 2, 0.06],
      [7, 0, 0.05],
      [0, 1, 0.035],
      [2, 2, 0.035],
      [4, 3, 0.035],
      [6, 1, 0.035],
      [7, 1, 0.035],
    ])
      man(c, r, INK, tall);
    k.tube(0.013, 0.013, 0.09, CREAM, 0.21, y + 0.012, 0.21, { r: SIDE, seg: 8 }); // one that fell
  },
  typewriter: (k) => {
    const y = table(k, 0.6, 0.48);
    const teal = '#2f7f86';
    k.box(0.36, 0.07, 0.34, teal, 0, y + 0.04, 0.02, 0.026);
    k.box(0.35, 0.1, 0.15, teal, 0, y + 0.1, -0.08, 0.03);
    k.tube(0.028, 0.028, 0.42, INK, 0, y + 0.17, -0.1, { r: SIDE });
    for (const x of [-0.215, 0.215])
      k.tube(0.034, 0.034, 0.022, BRASS, x, y + 0.17, -0.1, { r: SIDE, ...SHINE });
    k.sheetOf(0.22, 0.24, '#fff8ea', 0, y + 0.29, -0.115, { r: [-0.16, 0, 0] });
    k.sheetOf(0.22, 0.24, '#e8dcc6', 0, y + 0.29, -0.117, { r: [0.16, Math.PI, 0] });
    for (let i = 0; i < 5; i += 1)
      k.box(
        i === 4 ? 0.09 : 0.16,
        0.007,
        0.002,
        '#6d5a66',
        i === 4 ? -0.035 : 0,
        y + 0.37 - i * 0.026,
        -0.1005 - (0.08 - i * 0.026) * 0.16,
        0.0005,
      );
    for (let r = 0; r < 4; r += 1)
      for (let i = 0; i < 9; i += 1)
        k.tube(
          0.012,
          0.012,
          0.012,
          r === 3 && i > 6 ? '#ff7a59' : CREAM,
          -0.128 + i * 0.032 + (r % 2) * 0.008,
          y + 0.105 - r * 0.012,
          0.04 + r * 0.036,
          { seg: 9 },
        );
    k.box(0.2, 0.012, 0.02, CREAM, 0, y + 0.076, 0.176, 0.005);
    k.box(0.22, 0.02, 0.3, '#fff8ea', -0.2, 0.012, 0.36, 0.002, { r: [0, 0.3, 0] }); // the pages so far
  },
  chai: (k) => {
    const y = table(k, 0.56, 0.44);
    k.tube(0.24, 0.22, 0.014, STEEL, 0, y + 0.008, 0, { seg: 34, ...SHINE });
    // the kettle
    k.ball(0.105, '#b9c0cf', -0.07, y + 0.1, -0.04, [1.1, 0.86, 1.1], SHINE);
    k.tube(0.05, 0.075, 0.03, STEEL, -0.07, y + 0.187, -0.04, SHINE);
    k.ball(0.016, INK, -0.07, y + 0.215, -0.04, undefined, { seg: 8 });
    k.tube(0.012, 0.022, 0.14, '#b9c0cf', 0.06, y + 0.13, -0.04, {
      r: [0, 0, -0.85],
      seg: 10,
      ...SHINE,
    });
    k.ring(0.1, 0.009, INK, -0.07, y + 0.165, -0.04, { arc: Math.PI, seg: 20 });
    // cutting chai, and biscuits to dip
    for (const [x, z, full] of [
      [0.12, 0.1, 0.062],
      [0.02, 0.14, 0.05],
      [0.16, -0.02, 0.066],
    ]) {
      k.tube(0.032, 0.024, 0.085, '#f3e3d2', x, y + 0.055, z, { seg: 10, ...SHINE });
      k.tube(0.0325, 0.025, full, '#b5642f', x, y + 0.02 + full / 2, z, { seg: 10 });
    }
    k.tube(0.075, 0.055, 0.016, CREAM, -0.13, y + 0.02, 0.15, { seg: 22 });
    for (let i = 0; i < 4; i += 1)
      k.box(
        0.055,
        0.011,
        0.036,
        '#e0a860',
        -0.14 + i * 0.012,
        y + 0.034 + i * 0.011,
        0.15 - (i % 2) * 0.01,
        0.003,
        { r: [0, i * 0.5, 0] },
      );
  },
  guitar: (k) => {
    blob(k, 0.36, 0.3);
    const body = '#dc9245';
    const back = { r: [-0.1, 0, 0] };
    k.ball(0.18, body, 0, 0.3, 0, [1, 0.88, 0.27], { ...back, ...SHINE });
    k.ball(0.135, body, 0, 0.485, -0.02, [1, 0.86, 0.34], { ...back, ...SHINE });
    k.tube(0.05, 0.05, 0.012, '#3a1c10', 0, 0.42, 0.037, { r: [Math.PI / 2 - 0.1, 0, 0], seg: 22 });
    k.box(0.1, 0.018, 0.016, '#3a1c10', 0, 0.255, 0.052, 0.005, back);
    k.box(0.046, 0.5, 0.024, '#5a2f1a', 0, 0.8, -0.045, 0.006, back);
    for (let i = 0; i < 8; i += 1)
      k.box(0.046, 0.005, 0.026, BRASS, 0, 0.62 + i * 0.05, -0.027 - i * 0.005, 0.001, back);
    k.box(0.075, 0.13, 0.02, '#3a1c10', 0, 1.1, -0.076, 0.012, back);
    for (const x of [-1, 1])
      for (const y of [1.07, 1.12])
        k.ball(0.011, BRASS, x * 0.045, y, -0.074, undefined, { seg: 6, ...SHINE });
    k.box(0.022, 0.8, 0.003, CREAM, 0, 0.66, 0.012, 0.001, back);
    for (const x of [-1, 1]) {
      k.tube(0.01, 0.01, 0.36, INK, x * 0.11, 0.13, 0.04, {
        r: [0.5, 0, x * 0.35],
        seg: 8,
        ...SHINE,
      });
      k.tube(0.01, 0.01, 0.5, INK, x * 0.05, 0.24, -0.12, { r: [0.3, 0, 0], seg: 8, ...SHINE });
    }
  },
  mic: (k) => {
    blob(k, 0.32, 0.32);
    k.tube(0.13, 0.145, 0.025, INK, 0, 0.014, 0, { seg: 28, ...SHINE });
    k.tube(0.012, 0.014, 1.16, STEEL, 0, 0.6, 0, { seg: 10, ...SHINE });
    k.tube(0.02, 0.02, 0.05, INK, 0, 0.72, 0, { seg: 10 });
    k.piece(
      0,
      1.2,
      0,
      0,
      () => {
        const r = [-0.32, 0, 0];
        k.box(0.115, 0.17, 0.085, STEEL, 0, 0.06, 0.01, 0.04, { r, ...SHINE });
        for (const x of [-0.034, 0, 0.034])
          k.box(0.013, 0.13, 0.09, INK, x, 0.062, 0.013, 0.005, { r });
        k.box(0.12, 0.018, 0.092, '#ff5fa8', 0, 0.06, 0.012, 0.006, { r });
        k.ring(0.034, 0.01, STEEL, 0, -0.03, 0, { seg: 14, ...SHINE });
      },
      { still: true },
    );
    // the lead, coiled on the floor
    for (const [r, x] of [
      [0.09, 0.1],
      [0.075, 0.12],
    ])
      k.ring(r, 0.007, INK, x, 0.012, 0.13, { r: FLAT });
  },
  hatstand: (k) => {
    blob(k, 0.36, 0.36);
    k.tube(0.02, 0.024, 1.5, '#5a2f1a', 0, 0.76, 0, { seg: 10 });
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      k.tube(0.012, 0.014, 0.24, '#5a2f1a', Math.cos(a) * 0.09, 0.05, Math.sin(a) * 0.09, {
        r: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15],
        seg: 8,
      });
      k.ball(0.02, BRASS, Math.cos(a) * 0.1, 1.42, Math.sin(a) * 0.1, undefined, {
        seg: 8,
        ...SHINE,
      });
      k.tube(0.009, 0.009, 0.12, BRASS, Math.cos(a) * 0.05, 1.4, Math.sin(a) * 0.05, {
        r: [0, -a, Math.PI / 2 + 0.3],
        seg: 6,
        ...SHINE,
      });
    }
    // the hat
    k.tube(0.15, 0.16, 0.014, '#4a3f4f', 0, 1.53, 0, { seg: 28, r: [0.12, 0, 0.08] });
    k.tube(0.074, 0.09, 0.1, '#4a3f4f', 0, 1.585, 0, { seg: 22, r: [0.12, 0, 0.08] });
    k.tube(0.0915, 0.0925, 0.026, '#a63d4a', 0, 1.55, 0, { seg: 22, r: [0.12, 0, 0.08] });
    // the coat
    const coat = '#c2a06c';
    k.box(0.32, 0.2, 0.13, coat, 0.01, 1.27, 0.07, 0.06);
    k.tube(0.125, 0.2, 0.74, coat, 0.01, 0.88, 0.07, { seg: 14, s: [1, 1, 0.55] });
    k.box(0.018, 0.78, 0.02, '#8c6f45', 0.01, 0.92, 0.158, 0.004, { r: [-0.05, 0, 0] });
    k.box(0.3, 0.04, 0.17, '#8c6f45', 0.01, 0.98, 0.07, 0.012);
    k.box(0.04, 0.05, 0.02, BRASS, 0.01, 0.98, 0.16, 0.006, SHINE);
    for (const x of [-1, 1]) {
      k.box(0.07, 0.14, 0.018, '#d8bb8a', 0.01 + x * 0.05, 1.29, 0.14, 0.006, {
        r: [0, 0, x * 0.45],
      });
      k.tube(0.042, 0.05, 0.5, coat, 0.01 + x * 0.17, 1.04, 0.07, { r: [0, 0, x * 0.1], seg: 10 });
    }
  },
  camera: (k) => {
    blob(k, 0.4, 0.4);
    tripod(k, 0.86);
    k.tube(0.03, 0.03, 0.06, INK, 0, 0.88, 0, { seg: 10 });
    k.box(0.19, 0.17, 0.24, '#353043', 0, 1.0, 0, 0.022);
    k.box(0.192, 0.03, 0.242, '#d1495b', 0, 0.95, 0, 0.006);
    k.tube(0.058, 0.05, 0.13, INK, 0, 1.01, 0.18, { r: FLAT, seg: 22, ...SHINE });
    k.tube(0.043, 0.043, 0.006, '#8ec9ff', 0, 1.01, 0.247, { r: FLAT, seg: 22, ...LIT });
    k.box(0.07, 0.05, 0.1, INK, -0.03, 1.115, -0.03, 0.012);
    k.tube(0.02, 0.02, 0.24, '#5b5468', 0.07, 1.13, 0.02, { r: FLAT, seg: 10 });
    k.ball(0.028, '#8a8398', 0.07, 1.13, 0.15, [1, 1, 1.4], { seg: 10 });
    k.ball(0.012, '#ff4f5e', 0.075, 1.06, 0.123, undefined, { seg: 8, ...LIT });
  },
  projector: (k) => {
    blob(k, 0.42, 0.42);
    tripod(k, 0.66, 0.21, '#5a2f1a');
    k.box(0.2, 0.03, 0.34, '#fff', 0, 0.68, 0, 0.01, WOOD);
    k.box(0.13, 0.21, 0.28, '#4a5a78', 0, 0.8, 0, 0.022);
    k.tube(0.034, 0.042, 0.11, STEEL, 0, 0.83, 0.18, { r: FLAT, ...SHINE });
    k.tube(0.028, 0.028, 0.006, '#fff3c4', 0, 0.83, 0.237, { r: FLAT, ...LIT });
    for (const [y, z, colour] of [
      [1.04, 0.1, '#d9a450'],
      [1.02, -0.16, '#cfd5e2'],
    ]) {
      k.ring(0.125, 0.012, colour, 0.02, y, z, { r: [0, Math.PI / 2, 0], seg: 28, ...SHINE });
      k.tube(0.085, 0.085, 0.022, '#2a1d2e', 0.02, y, z, { r: SIDE, seg: 24 });
      for (let i = 0; i < 3; i += 1)
        k.box(0.012, 0.24, 0.026, colour, 0.02, y, z, 0.004, {
          r: [(i * Math.PI) / 3, 0, 0],
          ...SHINE,
        });
      k.tube(0.022, 0.022, 0.04, colour, 0.02, y, z, { r: SIDE, seg: 12, ...SHINE });
    }
    for (let i = 0; i < 4; i += 1)
      k.box(0.008, 0.02, 0.05, INK, 0.066, 0.87 - i * 0.035, -0.06, 0.002);
  },
  telescope: (k) => {
    blob(k, 0.42, 0.42);
    tripod(k, 0.74, 0.21, '#7a4a2e');
    k.ball(0.036, BRASS, 0, 0.77, 0, undefined, { seg: 12, ...SHINE });
    k.piece(
      0,
      0.82,
      0,
      0,
      () => {
        const r = [Math.PI / 2 - 0.62, 0, 0];
        const along = (d) => [0, Math.sin(0.62) * d, Math.cos(0.62) * d];
        k.tube(0.056, 0.05, 0.42, '#345b93', ...along(0.1), { r, seg: 22, ...SHINE });
        k.tube(0.063, 0.063, 0.04, BRASS, ...along(0.31), { r, seg: 22, ...SHINE });
        k.tube(0.05, 0.05, 0.006, '#bfe3ff', ...along(0.332), { r, seg: 22, ...LIT });
        k.tube(0.052, 0.052, 0.03, BRASS, ...along(-0.1), { r, seg: 22, ...SHINE });
        k.tube(0.032, 0.03, 0.16, '#27406b', ...along(-0.18), { r, seg: 18, ...SHINE });
        k.tube(0.022, 0.03, 0.05, INK, ...along(-0.28), { r, seg: 14 });
      },
      { still: true },
    );
  },
  cricket: (k) => {
    blob(k, 0.4, 0.26);
    k.box(0.34, 0.035, 0.1, '#fff', 0, 0.018, 0, 0.01, WOOD);
    for (const x of [-0.09, 0, 0.09])
      k.tube(0.015, 0.015, 0.72, '#f0cf95', x, 0.39, 0, { seg: 10 });
    for (const x of [-0.045, 0.045])
      k.tube(0.009, 0.009, 0.085, '#d1495b', x, 0.758, 0, { r: SIDE, seg: 8 });
    // the bat, leaning
    k.piece(
      -0.2,
      0,
      0.06,
      0,
      () => {
        const r = [-0.12, 0, -0.16];
        k.box(0.105, 0.5, 0.042, '#e9c795', 0, 0.27, 0, 0.018, { r });
        k.box(0.107, 0.12, 0.044, '#345b93', 0.017, 0.38, -0.012, 0.012, { r });
        k.tube(0.016, 0.018, 0.27, '#d1495b', 0.062, 0.64, -0.045, { r, seg: 10 });
      },
      { still: true },
    );
    k.ball(0.036, '#c22f3b', 0.1, 0.037, 0.15, undefined, { seg: 14, ...SHINE });
    k.ring(0.036, 0.003, CREAM, 0.1, 0.037, 0.15, { r: [0.4, 0.5, 0] });
  },
  amp: (k) => {
    blob(k, 0.5, 0.34);
    k.box(0.36, 0.34, 0.2, INK, 0.07, 0.19, -0.02, 0.022);
    k.box(0.31, 0.2, 0.01, '#a59a86', 0.07, 0.145, 0.082, 0.006, { cell: 'weave' });
    k.box(0.32, 0.05, 0.012, BRASS, 0.07, 0.3, 0.082, 0.004, SHINE);
    for (let i = 0; i < 5; i += 1)
      k.tube(0.012, 0.012, 0.018, INK, -0.04 + i * 0.052, 0.3, 0.096, { r: FLAT, seg: 10 });
    k.ball(0.009, '#ff4f5e', 0.21, 0.3, 0.094, undefined, { seg: 8, ...LIT });
    k.box(0.14, 0.02, 0.03, BRASS, 0.07, 0.372, -0.02, 0.008, SHINE);
    k.piece(-0.17, 0, 0.06, 0, () => electric(k, 0, 0, '#d1303f'), { still: true });
    k.ring(0.05, 0.006, '#ff7a59', 0.12, 0.012, 0.2, { r: FLAT });
    k.ring(0.066, 0.006, '#ff7a59', 0.13, 0.012, 0.19, { r: FLAT });
  },
  boombox: (k, slot) => {
    const y = slot === 'side' ? 0.3 : 0;
    if (y) {
      blob(k, 0.44, 0.34);
      for (const h of [0.05, 0.15, 0.25]) {
        for (const z of [-0.14, 0.14]) k.box(0.36, 0.07, 0.014, '#e0503f', 0, h, z, 0.004);
        for (const x of [-0.175, 0.175]) k.box(0.014, 0.07, 0.28, '#c23f30', x, h, 0, 0.004);
      }
      k.box(0.36, 0.012, 0.29, '#c23f30', 0, 0.29, 0, 0.003);
    }
    k.box(0.44, 0.23, 0.12, '#39425f', 0, y + 0.118, 0, 0.024);
    k.box(0.42, 0.045, 0.006, STEEL, 0, y + 0.2, 0.06, 0.003, SHINE);
    for (const x of [-0.14, 0.14]) {
      k.tube(0.072, 0.072, 0.012, STEEL, x, y + 0.095, 0.06, { r: FLAT, seg: 26, ...SHINE });
      k.tube(0.06, 0.05, 0.014, INK, x, y + 0.095, 0.064, { r: FLAT, seg: 26 });
      k.tube(0.02, 0.02, 0.018, '#7be0e8', x, y + 0.095, 0.066, { r: FLAT, seg: 14, ...LIT });
    }
    k.box(0.1, 0.066, 0.01, INK, 0, y + 0.1, 0.062, 0.006);
    for (const x of [-0.022, 0.022]) k.ring(0.011, 0.004, CREAM, x, y + 0.1, 0.069, { seg: 10 });
    for (let i = 0; i < 6; i += 1)
      k.box(
        0.022,
        0.016,
        0.016,
        i === 0 ? '#ff5fa8' : CREAM,
        -0.066 + i * 0.026,
        y + 0.238,
        0.01,
        0.003,
      );
    for (let i = 0; i < 7; i += 1)
      k.box(
        0.01,
        0.008 + ((i * 5) % 4) * 0.007,
        0.004,
        '#c9f27b',
        -0.16 + i * 0.016,
        y + 0.2,
        0.066,
        0.001,
        LIT,
      );
    for (const x of [-0.19, 0.19])
      k.box(0.018, 0.07, 0.018, STEEL, x, y + 0.265, -0.02, 0.004, SHINE);
    k.box(0.4, 0.02, 0.022, STEEL, 0, y + 0.3, -0.02, 0.008, SHINE);
    k.tube(0.0035, 0.005, 0.34, STEEL, 0.25, y + 0.36, -0.04, {
      r: [0, 0, -0.5],
      seg: 6,
      ...SHINE,
    });
  },
  dhol: (k) => {
    blob(k, 0.48, 0.34);
    const y = 0.2;
    k.tube(0.175, 0.15, 0.2, '#c9472f', -0.1, y, 0, { r: SIDE, seg: 26 });
    k.tube(0.15, 0.175, 0.2, '#c9472f', 0.1, y, 0, { r: SIDE, seg: 26 });
    for (const x of [-0.205, 0.205]) {
      k.tube(0.165, 0.165, 0.02, '#e8b23a', x * 0.95, y, 0, { r: SIDE, seg: 26 });
      k.tube(0.145, 0.145, 0.024, CREAM, x, y, 0, { r: SIDE, seg: 26 });
    }
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      k.tube(0.005, 0.005, 0.38, CREAM, 0, y + Math.cos(a) * 0.168, Math.sin(a) * 0.168, {
        r: [0, i % 2 ? 0.14 : -0.14, Math.PI / 2],
        seg: 5,
      });
    }
    k.ring(0.172, 0.011, '#e8b23a', 0, y, 0, { r: [0, Math.PI / 2, 0], seg: 26 });
    for (const [x, c] of [
      [-0.05, '#d9366f'],
      [0.02, '#2f8f8f'],
      [0.09, '#e8b23a'],
    ]) {
      k.tube(0.004, 0.004, 0.08, c, x, y - 0.03, 0.182, { seg: 5 });
      k.tube(0.008, 0.02, 0.05, c, x, y - 0.09, 0.182, { seg: 8 });
    }
    k.tube(0.009, 0.009, 0.4, '#8a5a35', 0.05, 0.4, 0.02, { r: [0.4, 0, 1.35], seg: 8 });
    k.box(0.36, 0.05, 0.05, '#5a2f1a', 0, 0.025, 0.12, 0.01);
    k.box(0.36, 0.05, 0.05, '#5a2f1a', 0, 0.025, -0.12, 0.01);
  },
  popcorn: (k) => {
    blob(k, 0.4, 0.36);
    k.tube(0.15, 0.13, 0.36, '#8f2435', 0, 0.18, 0, { seg: 24 });
    k.tube(0.16, 0.16, 0.045, '#c9732f', 0, 0.38, 0, { seg: 24 });
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      k.box(
        0.047,
        0.24,
        0.012,
        i % 2 ? '#e2404a' : '#fff8ea',
        Math.cos(a) * 0.092,
        0.52,
        Math.sin(a) * 0.092,
        0.003,
        { r: [0, Math.PI / 2 - a, 0] },
      );
    }
    for (let i = 0; i < 34; i += 1) {
      const a = i * 2.4;
      const r = 0.018 * Math.sqrt(i) + (i > 30 ? 0.03 : 0);
      k.ball(
        0.024,
        ['#fff3c9', '#ffe49a', '#fffaf0'][i % 3],
        Math.cos(a) * r,
        0.65 + (0.1 - r) * 0.55,
        Math.sin(a) * r,
        [1, 0.85, 1.1],
        { seg: 7 },
      );
    }
    // the clapperboard against it
    k.piece(
      0.13,
      0,
      0.19,
      16,
      () => {
        const r = [-0.3, 0, 0];
        k.box(0.26, 0.19, 0.012, INK, 0, 0.1, 0, 0.004, { r });
        for (let i = 0; i < 5; i += 1)
          k.box(0.03, 0.03, 0.014, i % 2 ? INK : CREAM, -0.1 + i * 0.05, 0.215, -0.035, 0.002, {
            r: [-0.3, 0, 0.12],
          });
        for (const [w, y] of [
          [0.2, 0.13],
          [0.14, 0.095],
          [0.17, 0.06],
        ])
          k.box(w, 0.006, 0.002, CREAM, (w - 0.2) / 2, y, 0.012 - (y - 0.06) * 0.3, 0.001, { r });
      },
      { still: true },
    );
  },
  disco: (k) => {
    bracket(k);
    k.tube(0.003, 0.003, 0.18, STEEL, 0, -0.09, 0, { seg: 5 });
    k.tube(0.02, 0.026, 0.03, STEEL, 0, -0.18, 0, { seg: 12, ...SHINE });
    const g = new SphereGeometry(0.15, 18, 12).toNonIndexed();
    g.computeVertexNormals(); // flat little mirrors
    k.add(g, '#d5dcf2', 0, -0.335, 0, SHINE);
    const colours = ['#ffffff', '#7be0e8', '#ff9fd0', '#ffe7a0'];
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4;
      const y = 1 - (i / 25) * 2;
      const r = Math.sqrt(1 - y * y);
      k.ball(
        0.011,
        colours[i % 4],
        Math.cos(a) * r * 0.147,
        -0.335 + y * 0.147,
        Math.sin(a) * r * 0.147,
        [1, 1, 1],
        { seg: 6, ...LIT },
      );
    }
  },
  kite: (k) => {
    bracket(k);
    k.tube(0.002, 0.002, 0.1, CREAM, 0, -0.05, 0.01, { seg: 4 });
    k.piece(
      0,
      -0.24,
      0.03,
      -12, // its tail blown aside, so it hangs clear of the notes below
      () => {
        const r = [0, 0, Math.PI / 4];
        k.box(0.25, 0.25, 0.006, '#ff5fa8', 0, 0, 0, 0.002, { r });
        k.box(0.122, 0.122, 0.008, '#ffd84a', 0, 0.089, 0, 0.001, { r });
        k.box(0.122, 0.122, 0.008, '#38b6a5', 0, -0.089, 0, 0.001, { r });
        k.box(0.006, 0.36, 0.012, '#8a5a35', 0, 0, 0.002, 0.002);
        k.ring(0.19, 0.004, '#8a5a35', 0, -0.13, 0.006, {
          arc: 2.0,
          r: [0, 0, Math.PI / 2 - 1],
          seg: 16,
        });
        k.add(new ConeGeometry(0.045, 0.06, 3), '#ff5fa8', 0, -0.196, 0, { s: [1, 1, 0.15] });
        for (let i = 0; i < 5; i += 1)
          k.box(
            0.05,
            0.02,
            0.004,
            ['#ffd84a', '#ff5fa8', '#38b6a5'][i % 3],
            -0.05 - i * 0.052,
            -0.225 + Math.sin(i * 1.3) * 0.018,
            0,
            0.002,
            { r: [0, 0, Math.sin(i * 1.7) * 0.6] },
          );
      },
      { still: true },
    );
  },
  lantern: (k, slot) => {
    const y = slot === 'hang' ? -0.42 : 0;
    if (slot === 'hang') {
      bracket(k);
      k.tube(0.004, 0.004, 0.1, BRASS, 0, -0.05, 0, { seg: 5, ...SHINE });
    }
    k.tube(0.095, 0.11, 0.022, BRASS, 0, y + 0.012, 0, { seg: 6, ...SHINE });
    k.tube(0.075, 0.075, 0.19, '#ffb765', 0, y + 0.115, 0, { seg: 6, ...LIT });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6 - Math.PI / 6;
      k.tube(0.007, 0.007, 0.2, BRASS, Math.sin(a) * 0.084, y + 0.118, Math.cos(a) * 0.084, {
        seg: 6,
        ...SHINE,
      });
    }
    for (const h of [0.07, 0.165])
      k.ring(0.082, 0.005, BRASS, 0, y + h, 0, { r: FLAT, seg: 6, ...SHINE });
    k.tube(0.03, 0.105, 0.075, BRASS, 0, y + 0.255, 0, { seg: 6, ...SHINE });
    k.ball(0.022, BRASS, 0, y + 0.3, 0, undefined, { seg: 8, ...SHINE });
    k.ring(0.026, 0.005, BRASS, 0, y + 0.335, 0, { seg: 12, ...SHINE });
  },
  radio: (k) => {
    k.box(0.36, 0.22, 0.15, '#c9472f', 0, 0.12, 0, 0.034);
    k.box(0.33, 0.19, 0.01, '#e9c795', 0, 0.12, 0.073, 0.02, WOOD);
    k.box(0.17, 0.13, 0.008, '#d8c3a0', -0.065, 0.12, 0.08, 0.01, { cell: 'weave' });
    k.box(0.1, 0.034, 0.008, '#ffe0a0', 0.095, 0.165, 0.081, 0.003, LIT);
    k.box(0.003, 0.03, 0.01, '#e2404a', 0.11, 0.165, 0.083, 0.001);
    for (const [x, r] of [
      [0.07, 0.021],
      [0.125, 0.021],
    ])
      k.tube(r, r, 0.022, BRASS, x, 0.088, 0.086, { r: FLAT, seg: 16, ...SHINE });
    k.tube(0.003, 0.004, 0.34, STEEL, 0.15, 0.36, -0.04, { r: [0, 0, -0.4], seg: 6, ...SHINE });
    for (const x of [-0.13, 0.13]) k.box(0.04, 0.014, 0.1, INK, x, 0.007, 0, 0.004);
  },
  rocket: (k) => {
    k.tube(0.09, 0.11, 0.02, '#4a5a78', 0, 0.01, 0, { seg: 24 });
    k.tube(0.045, 0.06, 0.2, CREAM, 0, 0.17, 0, { seg: 20, ...SHINE });
    k.tube(0.034, 0.045, 0.06, CREAM, 0, 0.3, 0, { seg: 20, ...SHINE });
    k.add(new ConeGeometry(0.034, 0.1, 20), '#e2404a', 0, 0.38, 0, SHINE);
    k.ring(0.059, 0.006, '#e2404a', 0, 0.09, 0, { r: FLAT, ...SHINE });
    k.tube(0.022, 0.022, 0.012, '#8ec9ff', 0, 0.24, 0.045, { r: FLAT, seg: 16, ...LIT });
    k.ring(0.024, 0.005, BRASS, 0, 0.24, 0.05, { seg: 16, ...SHINE });
    for (let i = 0; i < 3; i += 1)
      k.piece(
        0,
        0,
        0,
        i * 120 + 30,
        () =>
          k.box(0.012, 0.13, 0.075, '#e2404a', 0, 0.085, 0.085, 0.005, {
            r: [0.5, 0, 0],
            ...SHINE,
          }),
        { still: true },
      );
    k.add(new ConeGeometry(0.036, 0.07, 14), '#ffb347', 0, 0.045, 0, {
      r: [Math.PI, 0, 0],
      ...LIT,
    });
  },
  flowers: (k) => {
    k.tube(0.045, 0.065, 0.16, '#345b93', 0, 0.08, 0, { seg: 20, ...SHINE });
    k.ring(0.046, 0.008, BRASS, 0, 0.16, 0, { r: FLAT, seg: 20, ...SHINE });
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4;
      const r = i ? 0.05 + (i % 3) * 0.026 : 0;
      const y = 0.33 - r * 0.55 + (i % 2) * 0.025;
      k.tube(
        0.004,
        0.004,
        y - 0.12,
        '#3f7a4a',
        Math.cos(a) * r * 0.55,
        (y + 0.12) / 2,
        Math.sin(a) * r * 0.55,
        { r: [Math.sin(a) * r * 2.6, 0, -Math.cos(a) * r * 2.6], seg: 5 },
      );
      const c = ['#d6203f', '#ef4c63', '#b3142f'][i % 3];
      k.ball(0.036, c, Math.cos(a) * r, y, Math.sin(a) * r, [1, 0.9, 1], { seg: 10 });
      k.ball(0.021, '#ff8a9a', Math.cos(a) * r, y + 0.018, Math.sin(a) * r, [1, 0.8, 1], {
        seg: 7,
      });
      if (i % 2)
        k.ball(
          0.028,
          '#3f7a4a',
          Math.cos(a + 0.6) * (r + 0.03),
          y - 0.05,
          Math.sin(a + 0.6) * (r + 0.03),
          [1.2, 0.3, 0.7],
          { seg: 7 },
        );
    }
  },
  bonsai: (k) => {
    k.box(0.25, 0.06, 0.16, '#345b93', 0, 0.045, 0, 0.014, SHINE);
    for (const x of [-0.09, 0.09]) k.box(0.03, 0.02, 0.12, INK, x, 0.01, 0, 0.004);
    k.box(0.22, 0.012, 0.13, '#3b2a1c', 0, 0.075, 0, 0.004);
    const bark = '#6b4327';
    k.tube(0.018, 0.028, 0.11, bark, -0.02, 0.13, 0, { r: [0, 0, 0.4], seg: 9 });
    k.tube(0.014, 0.018, 0.11, bark, -0.022, 0.215, 0, { r: [0, 0, -0.5], seg: 9 });
    k.tube(0.009, 0.013, 0.1, bark, 0.03, 0.285, 0, { r: [0, 0, -0.4], seg: 8 });
    k.tube(0.007, 0.01, 0.1, bark, -0.075, 0.23, 0, { r: [0, 0, 1.1], seg: 8 });
    for (const [x, y, z, r, c] of [
      [0.05, 0.34, 0, 0.085, '#3f8f5a'],
      [-0.12, 0.26, 0.01, 0.065, '#4aa368'],
      [0.12, 0.27, 0.02, 0.055, '#2f7d4d'],
      [-0.01, 0.375, -0.01, 0.06, '#5bb878'],
    ])
      k.ball(r, c, x, y, z, [1.25, 0.5, 1], { seg: 12 });
  },
};

/** An arm out of the back wall for things that hang. */
const bracket = (k) => {
  k.box(0.05, 0.09, 0.016, BRASS, 0, 0.0, -0.25, 0.006, SHINE);
  k.tube(0.008, 0.008, 0.26, BRASS, 0, 0.005, -0.125, { r: FLAT, seg: 8, ...SHINE });
  k.ball(0.014, BRASS, 0, 0.005, 0.008, undefined, { seg: 8, ...SHINE });
};

/** Some things say more from the side: seen from the front, a telescope is only a circle. */
const TURN = { telescope: -62, camera: -52, projector: -58, kite: 40, cricket: 12 };

/** Puts the chosen objects ([{ id, slot }]) into the room's shapes. popAt(object): when it pops in. */
export const buildObjects = (k, objects, popAt) => {
  for (const { id, slot } of objects) {
    const [x, y, z, turn] = SLOT_AT[slot] || [];
    if (!SHAPES[id] || x === undefined) continue;
    k.piece(x, y, z, turn + (TURN[id] || 0), () => SHAPES[id](k, slot), {
      delay: popAt?.({ id, slot }) ?? null,
    });
  }
};
