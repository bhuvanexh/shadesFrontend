import { ConeGeometry, PlaneGeometry, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { HALF as S, WALL as H } from './contents';
import { seeded } from './paint';
import { buildObjects, objectBox } from './objects';
import { PALETTES } from './roomTaste';

// The furniture, as simple shapes in metres. The corner of the two walls is at −S, −S; the camera looks
// from +x, +z. Bins: `matte` (nearly everything), `shine` (metal, plastic), `lit` (things that glow by
// themselves) and `soft` (dark contact patches under things).

const WOOD = { cell: 'wood' };
const CREAM = '#f6ead9';
const INK = '#1f1a2a';
const BRASS = '#d9a450';
const SHINE = { bin: 'shine' };
const LIT = { bin: 'lit' };
const lay = [-Math.PI / 2, 0, 0];

/** A dark soft patch on the floor (or `up`: on the back wall, `left`: on the left wall). */
const shadow = (k, w, d, x, z, { y = 0.006, on = 'floor' } = {}) =>
  k.add(new PlaneGeometry(w * 1.5, d * 1.5), '#fff', x, y, z, {
    bin: 'soft',
    cell: 'full',
    r: on === 'floor' ? lay : on === 'left' ? [0, Math.PI / 2, 0] : [0, 0, 0],
  });

const leaf = (() => {
  const g = new SphereGeometry(1, 7, 6);
  g.scale(0.34, 0.05, 1).translate(0, 0, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1)
    p.setY(i, p.getY(i) - 0.16 * p.getZ(i) ** 2 + 0.12 * p.getX(i) ** 2);
  g.computeVertexNormals();
  return g;
})();
const plant = (k, x, y, z, size, n, lift, rnd) => {
  for (let i = 0; i < n; i += 1) {
    const s = size * (0.72 + rnd() * 0.5);
    k.piece(
      x,
      y,
      z,
      i * 137.5,
      (p) =>
        p.add(leaf, ['#2f7d55', '#3f9966', '#66b77f'][i % 3], 0, 0, 0, {
          s: [s, s, s],
          r: [-lift + rnd() * 0.7, 0, 0],
        }),
      { still: true },
    );
  }
};

const cloth = (w, h, d, bumps) => {
  const g = new RoundedBoxGeometry(w, h, d, 6, h * 0.46);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    p.setY(
      i,
      y +
        (y > 0
          ? Math.sin(x * 9 + z * 5) * bumps + Math.sin(z * 12 - x * 4) * bumps * 0.8
          : -0.05 - Math.sin(z * 14) * 0.02),
    );
  }
  g.computeVertexNormals();
  return g;
};

const drape = (w, h) => {
  const g = new PlaneGeometry(w, h, 26, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const u = p.getX(i);
    const v = (p.getY(i) + h / 2) / h;
    p.setZ(i, Math.sin(u * 62) * 0.026 * (1.2 - v * 0.4));
    p.setX(i, u * (1 - 0.24 * Math.sin(v * Math.PI) * (v < 0.6 ? 1 : 0.5)));
  }
  g.computeVertexNormals();
  return g;
};

/** Where the fairy lights hang: a point per bulb, and the wire through them. */
export const fairyLights = () => {
  const wire = [];
  const bulbs = [];
  const run = (at) => {
    for (let i = 0; i <= 40; i += 1) {
      const t = i / 40;
      const p = at(t);
      p.y -= Math.abs(Math.sin(t * Math.PI * 3)) * 0.1;
      wire.push(p);
      if (i % 2) bulbs.push(p);
    }
  };
  const reach = S * 2 - 0.1;
  run((t) => new Vector3(-S + 0.04, H - 0.07, S - 0.05 - t * reach));
  run((t) => new Vector3(-S + 0.04 + t * reach, H - 0.07, -S + 0.04));
  return { wire, bulbs };
};

/**
 * The whole room. palette: one of PALETTES; objects: what this person's taste brings ([{ id, slot }],
 * roomTaste.js). The rug keeps its carrom board, and the case its books, unless an object takes the spot.
 */
export const buildRoom = (k, { palette = PALETTES.classic, objects = [], popAt } = {}) => {
  const rnd = seeded(4242);
  const taken = new Set(objects.map((o) => o.slot));

  // Floor, rug and the pale edge where the walls are cut open.
  k.sheetOf(S * 2, S * 2, '#ffffff', 0, 0.002, 0, { r: lay, cell: 'floor' });
  k.box(S * 2, 0.11, 0.03, CREAM, 0, 0.055, -S + 0.018, 0.006);
  k.box(0.03, 0.11, S * 2, CREAM, -S + 0.018, 0.055, 0, 0.006);
  k.box(1.52, 0.022, 2.06, palette.rug.edge, 0.44, 0.012, 0.42, 0.01, { r: [0, 0.06, 0] });
  k.sheetOf(1.5, 2.04, '#ffffff', 0.44, 0.025, 0.42, { r: [-Math.PI / 2, 0, 0.06], cell: 'rug' });

  // ── The window ──
  k.piece(0.27, 1.84, -S, 0, () => {
    for (const [w, h, x, y] of [
      [1.28, 0.08, 0, 0.66],
      [1.28, 0.08, 0, -0.66],
      [0.08, 1.4, -0.6, 0],
      [0.08, 1.4, 0.6, 0],
      [0.034, 1.28, 0, 0],
      [1.14, 0.034, 0, 0.17],
    ])
      k.box(w, h, 0.09, CREAM, x, y, 0.045, 0.012);
    k.box(1.44, 0.05, 0.2, CREAM, 0, -0.72, 0.1, 0.012);
    k.tube(0.016, 0.016, 1.64, BRASS, 0, 0.83, 0.13, { r: [0, 0, Math.PI / 2], ...SHINE });
    for (const s of [-1, 1]) {
      const c = drape(0.28, 1.66);
      k.ball(0.032, BRASS, s * 0.82, 0.83, 0.13, undefined, { seg: 10, ...SHINE });
      k.add(c, palette.curtain[0], s * 0.68, 0, 0.13);
      k.add(c, palette.curtain[1], s * 0.68, 0, 0.128, { r: [0, Math.PI, 0] });
    }
    // Marigolds strung across the top.
    for (let i = 0; i <= 22; i += 1) {
      const t = i / 22;
      const y = 0.79 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.13;
      k.ball(0.028, i % 2 ? '#ff9a1f' : '#ffc53d', -0.52 + t * 1.04, y, 0.15, [1, 0.85, 1], {
        seg: 8,
      });
    }
    // On the sill: a small pot and a brass diya.
    k.tube(0.045, 0.034, 0.08, '#e8663f', -0.36, -0.655, 0.12);
    plant(k, -0.36, -0.62, 0.12, 0.05, 9, 0.8, rnd);
  });

  // ── The desk ──
  k.piece(0.66, 0, -S + 0.36, 0, () => {
    shadow(k, 1.86, 0.72, 0, 0);
    k.box(1.85, 0.055, 0.68, '#fff', 0, 0.75, 0, 0.016, WOOD);
    for (const x of [-0.84, 0.84])
      for (const z of [-0.26, 0.26])
        k.tube(0.022, 0.014, 0.73, '#7a4a2e', x, 0.365, z, { seg: 10 });
    k.box(0.5, 0.14, 0.56, '#fff', 0.58, 0.655, 0, 0.012, WOOD);
    k.box(0.14, 0.018, 0.02, BRASS, 0.58, 0.655, 0.292, 0.008, SHINE);
    // monitor, keyboard, mouse
    k.box(0.8, 0.48, 0.035, INK, 0.06, 1.18, -0.1, 0.015, SHINE);
    k.box(0.05, 0.2, 0.03, INK, 0.06, 0.88, -0.12, 0.01);
    k.box(0.28, 0.014, 0.18, INK, 0.06, 0.787, -0.1, 0.006);
    k.box(0.44, 0.02, 0.14, CREAM, 0.02, 0.79, 0.2, 0.008);
    for (let r = 0; r < 3; r += 1)
      for (let i = 0; i < 11; i += 1)
        k.box(
          0.03,
          0.014,
          0.03,
          r === 1 && i === 10 ? '#ff5c9e' : '#c4b3cc',
          -0.16 + i * 0.036,
          0.805,
          0.162 + r * 0.038,
          0.003,
        );
    k.ball(0.034, CREAM, 0.3, 0.785, 0.22, [0.8, 0.5, 1.2], { seg: 10 });
    // lamp
    k.tube(0.085, 0.095, 0.025, BRASS, -0.78, 0.79, -0.1, SHINE);
    k.tube(0.01, 0.01, 0.34, BRASS, -0.81, 0.96, -0.1, { r: [0, 0, 0.18], seg: 8, ...SHINE });
    k.tube(0.01, 0.01, 0.3, BRASS, -0.73, 1.2, -0.1, { r: [0, 0, -0.95], seg: 8, ...SHINE });
    k.tube(0.045, 0.115, 0.13, '#ffb347', -0.58, 1.26, -0.1, { r: [0, 0, 0.35] });
    k.tube(0.098, 0.098, 0.006, '#fff0c8', -0.602, 1.199, -0.1, { r: [0, 0, 0.35], ...LIT });
    // phone, mug, pencils, books, a small auto
    k.box(0.078, 0.155, 0.012, INK, 0.5, 0.858, 0.22, 0.008, { r: [-0.28, -0.2, 0] });
    k.sheetOf(0.066, 0.138, '#ff8fc0', 0.4985, 0.8602, 0.2272, { r: [-0.28, -0.2, 0], ...LIT });
    k.tube(0.043, 0.036, 0.095, '#ff7a59', -0.3, 0.825, 0.12);
    k.ring(0.028, 0.008, '#ff7a59', -0.25, 0.825, 0.12, { seg: 14 });
    k.tube(0.04, 0.036, 0.1, '#2f8f8f', -0.42, 0.827, -0.22);
    for (const [x, z, c, a] of [
      [-0.43, -0.23, '#ffc53d', 0.12],
      [-0.41, -0.21, '#e2543f', -0.16],
      [-0.42, -0.24, '#f6ead9', 0.03],
    ])
      k.tube(0.006, 0.006, 0.17, c, x, 0.9, z, { r: [0.05, 0, a], seg: 6 });
    k.box(0.24, 0.035, 0.17, '#2d6a8f', 0.7, 0.796, -0.14, 0.006, { r: [0, 0.12, 0] });
    k.box(0.22, 0.03, 0.16, '#edae49', 0.7, 0.829, -0.14, 0.006, { r: [0, -0.08, 0] });
    k.box(0.13, 0.05, 0.075, '#2f8f4e', 0.72, 0.876, -0.14, 0.018);
    k.box(0.1, 0.045, 0.07, '#ffc53d', 0.725, 0.92, -0.14, 0.018);
    for (const [x, z] of [
      [0.665, -0.14],
      [0.765, -0.105],
      [0.765, -0.175],
    ])
      k.tube(0.015, 0.015, 0.014, INK, x, 0.857, z, { r: [Math.PI / 2, 0, 0], seg: 10 });
  });

  // ── Chair, bag ──
  k.piece(0.5, 0, -0.62, 29, () => {
    shadow(k, 0.5, 0.5, 0, 0, { y: 0.034 });
    k.box(0.44, 0.09, 0.42, palette.chair, 0, 0.47, 0, 0.044);
    k.box(0.42, 0.4, 0.07, palette.chair, 0, 0.8, 0.21, 0.034, { r: [0.14, 0, 0] });
    k.box(0.05, 0.3, 0.03, BRASS, 0, 0.6, 0.235, 0.012, SHINE);
    k.tube(0.022, 0.022, 0.36, BRASS, 0, 0.26, 0, { seg: 10, ...SHINE });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      k.box(0.26, 0.026, 0.036, INK, Math.cos(a) * 0.13, 0.075, -Math.sin(a) * 0.13, 0.01, {
        r: [0, a, 0],
      });
      k.ball(0.028, INK, Math.cos(a) * 0.25, 0.034, -Math.sin(a) * 0.25, undefined, { seg: 8 });
    }
  });

  // ── The corkboard's frame (the notes are drawn with the covers) ──
  k.piece(1.43, 1.9, -S + 0.02, 0, () => k.box(0.56, 0.47, 0.03, '#d9b48a', 0, 0, 0.005, 0.01));

  // ── The bookcase ──
  k.piece(-1.13, 0, -S + 0.17, 0, () => {
    const W = 1.1;
    const rise = 0.446;
    shadow(k, W, 0.36, 0, 0.02);
    k.box(W, 2.33, 0.02, '#c9a58c', 0, 1.165, -0.14, 0.004, WOOD);
    for (const x of [-W / 2, W / 2]) k.box(0.035, 2.35, 0.31, '#fff', x, 1.175, 0, 0.01, WOOD);
    for (let i = 0; i < 6; i += 1) k.box(W, 0.03, 0.3, '#fff', 0, 0.09 + i * rise, 0, 0.008, WOOD);
    const colours = [
      '#d1495b',
      '#edae49',
      '#2d6a8f',
      '#3a7d6b',
      '#8a4f7d',
      '#e8dcc6',
      '#2a3a63',
      '#e07a4b',
      '#6f8f5a',
    ];
    const spines = (shelf, x0, x1) => {
      let x = x0;
      for (;;) {
        const w = 0.024 + rnd() * 0.028;
        const h = 0.24 + rnd() * 0.13;
        const lean = rnd() > 0.9 ? 0.16 : 0;
        if (x + w > x1) return;
        const y = 0.107 + shelf * rise + h / 2;
        const c = colours[Math.floor(rnd() * colours.length)];
        k.box(w, h, 0.2, c, x + w / 2 + lean * 0.12, y, 0, 0.004, { r: [0, 0, -lean] });
        if (rnd() > 0.4)
          k.box(
            w * 1.01,
            0.012,
            0.202,
            '#f3dcae',
            x + w / 2 + lean * 0.12,
            y + h * 0.28,
            0,
            0.001,
            { r: [0, 0, -lean] },
          );
        x += w + 0.002 + lean * 0.3;
      }
    };
    spines(4, -0.52, -0.06);
    spines(3, 0.4, 0.52);
    spines(2, -0.52, -0.3);
    spines(1, -0.02, 0.23);
    spines(0, 0.0, 0.52);
    k.box(0.17, 0.11, 0.09, INK, 0.12, 1.945, 0.03, 0.018);
    k.tube(0.04, 0.045, 0.07, BRASS, 0.12, 1.94, 0.1, { r: [Math.PI / 2, 0, 0], ...SHINE });
    k.ball(0.1, '#3aa0b8', 0.37, 2.015, 0.02, undefined, { seg: 22, ...SHINE });
    k.tube(0.05, 0.06, 0.025, BRASS, 0.37, 1.905, 0.02, SHINE);
    k.box(0.42, 0.25, 0.25, '#fff', -0.27, 0.235, 0.02, 0.03, { cell: 'weave' });
    k.tube(0.1, 0.075, 0.15, '#ff7a59', -0.3, 2.425, 0);
    plant(k, -0.3, 2.49, 0, 0.17, 18, 0.6, rnd);
    if (!taken.has('shelf')) {
      k.box(0.3, 0.05, 0.2, '#2a3a63', 0.25, 2.375, 0, 0.006);
      k.box(0.27, 0.04, 0.19, '#e07a4b', 0.24, 2.42, 0, 0.006, { r: [0, 0.14, 0] });
    }
  });

  // ── Records: the cabinet and the crate ──
  k.piece(-S + 0.25, 0, -0.79, 90, () => {
    shadow(k, 1.1, 0.5, 0, 0.02);
    shadow(k, 1.0, 0.5, 0, -0.245, { y: 0.75, on: 'back' });
    k.box(1.06, 0.46, 0.44, '#fff', 0, 0.36, 0, 0.018, WOOD);
    for (const x of [-0.46, 0.46])
      for (const z of [-0.16, 0.16])
        k.tube(0.02, 0.012, 0.13, BRASS, x, 0.065, z, { seg: 8, ...SHINE });
    for (const x of [-0.26, 0.26]) {
      k.box(0.5, 0.39, 0.02, '#ffd9b8', x, 0.36, 0.222, 0.006, WOOD);
      k.ball(0.014, BRASS, x > 0 ? 0.05 : -0.05, 0.36, 0.245, undefined, { seg: 8, ...SHINE });
    }
    k.box(0.5, 0.07, 0.36, INK, -0.02, 0.625, 0.01, 0.016, SHINE);
    k.tube(0.165, 0.165, 0.012, '#3a3446', -0.07, 0.662, 0.01, { seg: 30, ...SHINE });
    k.tube(0.014, 0.014, 0.02, '#ff5c9e', 0.18, 0.668, 0.13, { seg: 10 });
    for (const x of [-0.42, 0.42]) {
      k.box(0.17, 0.32, 0.18, '#e3c096', x, 0.75, -0.06, 0.016);
      for (const [r, y] of [
        [0.058, 0.69],
        [0.03, 0.83],
      ]) {
        k.tube(r, r * 0.7, 0.02, INK, x, y, 0.032, { r: [Math.PI / 2, 0, 0] });
        k.tube(r * 0.4, r * 0.4, 0.006, BRASS, x, y, 0.044, {
          r: [Math.PI / 2, 0, 0],
          seg: 12,
          ...SHINE,
        });
      }
    }
  });
  k.piece(-S + 0.72, 0, -0.98, 54, () => {
    shadow(k, 0.46, 0.4, 0, 0);
    for (const y of [0.06, 0.16, 0.26]) {
      for (const z of [-0.17, 0.17]) k.box(0.42, 0.07, 0.016, '#dcb488', 0, y, z, 0.004);
      for (const x of [-0.2, 0.2]) k.box(0.016, 0.07, 0.34, '#c99f74', x, y, 0, 0.004);
    }
  });

  // ── The bed, and who sleeps on it ──
  k.piece(-S + 0.56, 0, 0.83, 0, () => {
    shadow(k, 1.12, 1.84, 0, 0);
    shadow(k, 1.8, 0.7, -0.548, 0, { y: 0.42, on: 'left' });
    k.box(1.08, 0.2, 1.78, '#fff', 0, 0.17, 0, 0.025, WOOD);
    k.box(1.02, 0.2, 1.72, CREAM, 0, 0.35, 0, 0.07);
    for (let i = 0; i < 5; i += 1)
      k.box(0.21, 0.52, 0.09, palette.board, -0.43 + i * 0.215, 0.62, -0.87, 0.044);
    k.add(cloth(1.12, 0.2, 1.24, 0.013), palette.cover, 0.01, 0.43, 0.27);
    k.box(1.13, 0.07, 0.3, palette.fold, 0.01, 0.52, -0.3, 0.034);
    k.box(0.46, 0.15, 0.32, CREAM, -0.25, 0.53, -0.62, 0.07, { r: [0.34, 0.05, 0] });
    k.box(0.46, 0.15, 0.32, palette.pillow, 0.25, 0.53, -0.6, 0.07, { r: [0.4, -0.1, 0] });
    k.box(0.3, 0.12, 0.24, palette.bolster, 0.04, 0.6, -0.47, 0.055, { r: [0.62, 0.2, 0] });
    k.add(cloth(1.15, 0.07, 0.38, 0.008), palette.throw, 0.02, 0.56, 0.62, { cell: 'knit' });
  });

  // ── Bedside: a stool with a mushroom lamp and chai ──
  k.piece(-0.32, 0, 1.33, 0, () => {
    shadow(k, 0.34, 0.34, 0, 0);
    k.tube(0.18, 0.18, 0.035, '#fff', 0, 0.4, 0, { seg: 26, ...WOOD });
    for (let i = 0; i < 3; i += 1)
      k.tube(
        0.014,
        0.01,
        0.39,
        '#7a4a2e',
        Math.cos(i * 2.094) * 0.1,
        0.195,
        Math.sin(i * 2.094) * 0.1,
        { seg: 8 },
      );
    k.tube(0.03, 0.048, 0.12, CREAM, -0.03, 0.475, -0.02);
    k.add(
      new SphereGeometry(0.115, 24, 10, 0, Math.PI * 2, 0, 1.55),
      '#ffb072',
      -0.03,
      0.52,
      -0.02,
      { s: [1, 0.8, 1], ...LIT },
    );
    k.tube(0.024, 0.018, 0.055, '#b5642f', 0.1, 0.446, 0.07, { seg: 10, ...SHINE });
  });

  // ── On the rug: a game of carrom, unless their taste brings something else ──
  const carrom = () => {
    shadow(k, 0.62, 0.62, 0, 0, { y: 0.004 });
    for (const x of [-0.24, 0.24])
      for (const z of [-0.24, 0.24]) k.tube(0.02, 0.016, 0.13, '#5a2f1a', x, 0.065, z, { seg: 8 });
    k.box(0.62, 0.05, 0.62, '#6b3a20', 0, 0.15, 0, 0.01);
    k.sheetOf(0.6, 0.6, '#fff', 0, 0.1765, 0, { r: lay, cell: 'carrom' });
    const coins = [
      [0, 0, '#d13b2f'],
      [0.05, 0.01, '#f6ead9'],
      [-0.04, 0.03, '#1f1a2a'],
      [0.01, 0.05, '#f6ead9'],
      [-0.02, -0.05, '#1f1a2a'],
      [0.05, -0.04, '#1f1a2a'],
      [-0.15, 0.12, '#f6ead9'],
      [0.17, -0.14, '#1f1a2a'],
      [0.12, 0.16, '#f6ead9'],
    ];
    for (const [x, z, c] of coins) k.tube(0.021, 0.021, 0.012, c, x, 0.184, z, { seg: 14 });
    k.tube(0.028, 0.028, 0.013, '#ffc53d', -0.04, 0.185, 0.2, { seg: 14, ...SHINE });
  };
  if (!taken.has('rug')) k.piece(0.52, 0.026, 0.62, 12, carrom);
  buildObjects(k, objects, popAt);
  k.piece(1.16, 0.02, 1.02, 0, () => {
    shadow(k, 0.5, 0.5, 0, 0);
    k.ball(0.25, palette.cushions[0], 0, 0.09, 0, [1, 0.42, 1]);
    k.ball(0.018, '#ffc53d', 0, 0.195, 0, [1, 0.5, 1], { seg: 8 });
  });
  k.piece(0.18, 0.02, 1.34, 0, () => {
    k.ball(0.23, palette.cushions[1], 0, 0.085, 0, [1, 0.42, 1]);
    k.ball(0.018, '#e2543f', 0, 0.182, 0, [1, 0.5, 1], { seg: 8 });
  });

  // ── The tall plant ──
  k.piece(1.42, 0, -0.5, 0, () => {
    shadow(k, 0.42, 0.42, 0, 0);
    k.tube(0.17, 0.12, 0.28, CREAM, 0, 0.14, 0, { seg: 26 });
    k.tube(0.15, 0.15, 0.02, '#3a2418', 0, 0.275, 0);
    plant(k, 0, 0.3, 0, 0.31, 17, 1.25, rnd);
  });

  // ── Fairy lights ──
  const { wire, bulbs } = fairyLights();
  for (let i = 1; i < wire.length; i += 1) {
    const [a, b] = [wire[i - 1], wire[i]];
    if (a.distanceTo(b) > 0.4) continue;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const along = b.clone().sub(a);
    const flat = Math.hypot(along.x, along.z);
    const tilt = Math.atan2(along.y, flat);
    const alongX = Math.abs(along.x) > Math.abs(along.z);
    k.box(
      alongX ? along.length() : 0.007,
      0.007,
      alongX ? 0.007 : along.length(),
      INK,
      mid.x,
      mid.y,
      mid.z,
      0.001,
      {
        r: alongX ? [0, 0, Math.sign(along.x) * tilt] : [-Math.sign(along.z) * tilt, 0, 0],
      },
    );
  }
  for (const p of bulbs)
    k.ball(0.02, '#ffe0a0', p.x, p.y - 0.022, p.z, [1, 1.25, 1], { seg: 8, ...LIT });
};

const FUR = '#eca75f';
const STRIPE = '#c97a3c';

/** The cat curled up asleep, on its own so it can breathe and get up. */
export const buildSleeper = (k) => {
  k.ball(0.15, FUR, 0, 0.055, 0, [1.25, 0.7, 0.95]);
  k.ball(0.08, FUR, 0.155, 0.062, 0.07, [1.05, 0.88, 0.95]);
  for (const s of [-1, 1]) {
    k.add(new ConeGeometry(0.028, 0.055, 4), STRIPE, 0.15 + s * 0.038, 0.136, 0.06, {
      r: [0, 0.8, -s * 0.25],
    });
    k.ball(0.007, INK, 0.232 - (s > 0 ? 0 : 0.012), 0.07, 0.07 + s * 0.028, [0.5, 0.35, 1.4], {
      seg: 6,
    });
  }
  k.ball(0.009, '#ff8f9f', 0.241, 0.056, 0.07, undefined, { seg: 6 });
  k.ring(0.125, 0.027, STRIPE, 0.03, 0.028, 0.02, { r: [Math.PI / 2, 0, -0.2], arc: 2.5 });
  for (const x of [-0.08, -0.015, 0.05])
    k.ring(0.104, 0.009, STRIPE, x, 0.06, 0, { r: [0, Math.PI / 2, 0.4], arc: 2.4, seg: 14 });
};

/** Joints of the walking cat, in the order the engine poses them. */
export const JOINTS = {
  body: 0,
  head: 1,
  frontLeft: 2,
  frontRight: 3,
  backLeft: 4,
  backRight: 5,
  tail: 6,
};
export const HIP = [-0.095, 0.12];
/** The cat on its feet, looking along +x. Each part turns about its joint on the graphics chip. */
export const buildWalker = (k) => {
  const part = (joint, x, y, z, build) => {
    k.pop = [x, y, z, JOINTS[joint]];
    build();
  };
  part('body', 0, 0, 0, () => {
    k.ball(0.068, FUR, 0, 0.146, 0, [1.95, 1, 0.9]);
    k.ball(0.062, FUR, 0.075, 0.15, 0, [1.1, 1.08, 0.95]);
    k.ball(0.066, FUR, -0.08, 0.142, 0, [1.12, 1.06, 1]);
    for (const x of [-0.07, -0.02, 0.03])
      k.ring(0.064, 0.007, STRIPE, x, 0.15, 0, { r: [0, Math.PI / 2, 0], arc: Math.PI, seg: 12 });
  });
  part('head', 0.115, 0.185, 0, () => {
    k.ball(0.056, FUR, 0.155, 0.212, 0, [1, 0.94, 1.06]);
    k.ball(0.028, CREAM, 0.196, 0.196, 0, [0.9, 0.75, 1.15], { seg: 10 });
    k.ball(0.007, '#ff8f9f', 0.22, 0.205, 0, undefined, { seg: 6 });
    for (const s of [-1, 1]) {
      k.add(new ConeGeometry(0.022, 0.05, 4), STRIPE, 0.145, 0.268, s * 0.034, {
        r: [s * 0.2, 0.8, 0],
      });
      k.ball(0.009, INK, 0.2, 0.223, s * 0.024, [0.6, 1.15, 0.9], { seg: 8 });
    }
  });
  for (const [joint, x, z] of [
    ['frontLeft', 0.085, -0.034],
    ['frontRight', 0.085, 0.034],
    ['backLeft', -0.095, -0.038],
    ['backRight', -0.095, 0.038],
  ])
    part(joint, x, 0.12, z, () => {
      k.tube(0.024, 0.015, 0.11, FUR, x, 0.068, z, { seg: 9 });
      k.ball(0.02, CREAM, x + 0.007, 0.013, z, [1.25, 0.65, 1], { seg: 8 });
    });
  part('tail', -0.14, 0.165, 0, () => {
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      k.ball(
        0.019 - t * 0.006,
        i > 6 ? CREAM : i % 2 ? STRIPE : FUR,
        -0.145 - Math.sin(t * 1.5) * 0.085,
        0.165 + t * 0.15,
        0,
        [1, 1.2, 1],
        { seg: 8 },
      );
    }
  });
};

/** The outside of the box: a slab and two thick walls with a pale cut edge. */
export const buildShell = (k) => {
  const L = S * 2 + 0.14;
  k.box(L, 0.2, L, '#ffffff', 0, -0.101, 0, 0.035);
  k.box(L, H + 0.02, 0.14, '#ffffff', 0, H / 2, -S - 0.071, 0.02);
  k.box(0.14, H + 0.02, L, '#ffffff', -S - 0.071, H / 2, 0, 0.02);
};

// ── Where covers go. Films on the left wall (x runs towards the corner), books on the case, records
// at the cabinet. Each: centre, size, thickness, turn, and which way it faces. ──
const left = (u, y, w, h, frame) => ({
  p: [-S + 0.03, y, -u],
  w,
  h,
  d: 0.03,
  r: [0, Math.PI / 2, 0],
  n: [1, 0, 0],
  frame,
});
export const COVERS = {
  films: [
    left(-0.62, 2.13, 0.8, 1.2, BRASS),
    left(0.14, 2.52, 0.5, 0.75, INK),
    left(0.14, 1.7, 0.5, 0.75, CREAM),
    left(-1.37, 2.52, 0.5, 0.75, CREAM),
    left(-1.37, 1.7, 0.5, 0.75, INK),
    left(0.75, 2.52, 0.5, 0.75, CREAM),
    left(0.75, 1.7, 0.5, 0.75, INK),
  ],
  books: [
    [3, -0.4],
    [3, -0.13],
    [3, 0.14],
    [2, -0.13],
    [2, 0.14],
    [2, 0.41],
    [1, -0.4],
    [1, -0.16],
  ].map(([shelf, x]) => ({
    p: [-1.13 + x, 0.107 + shelf * 0.446 + 0.172, -S + 0.17 + 0.085],
    w: 0.235,
    h: 0.35,
    d: 0.035,
    r: [-0.09, 0, 0],
    n: [0, 0, 1],
    frame: CREAM,
  })),
  music: [
    {
      p: [-S + 0.25 - 0.15, 0.845, -0.79],
      w: 0.37,
      h: 0.37,
      d: 0.012,
      r: [-0.14, Math.PI / 2, 0, 'YXZ'],
      n: [1, 0, 0],
      frame: CREAM,
    },
    ...[1, 2, 3, 4, 5].map((i) => {
      const a = (54 * Math.PI) / 180;
      const z = 0.17 - i * 0.062;
      return {
        p: [-S + 0.72 + Math.sin(a) * z, 0.24, -0.98 + Math.cos(a) * z],
        w: 0.35,
        h: 0.35,
        d: 0.012,
        r: [-0.2, a, 0, 'YXZ'],
        n: [Math.sin(a), 0, Math.cos(a)],
        frame: CREAM,
      };
    }),
  ],
};
export const NOTES_AT = { p: [1.43, 1.9, -S + 0.042], w: 0.512, h: 0.42 };
/** Ticket stubs from plans they've been to: two rows under the corkboard, the newest first. */
export const STUBS_AT = Array.from({ length: 8 }, (_, i) => ({
  p: [1.23 + (i % 4) * 0.134, 1.54 - Math.floor(i / 4) * 0.1, -S + 0.006],
  tilt: [0.08, -0.05, 0.03, -0.1, -0.06, 0.09, -0.03, 0.05][i],
}));
export const SCREEN_AT = { p: [0.72, 1.18, -S + 0.36 - 0.081], w: 0.76, h: 0.44 };

/** What a tap can land on: [id, centre, size] boxes, checked nearest first. */
export const tapBoxes = (objects = []) => [
  ...objects.map(({ slot }) => [`object:${slot}`, ...objectBox(slot)]),
  ['plans', [0.66, 0.95, -S + 0.4], [1.9, 0.95, 0.75]],
  ['plans', [0.5, 0.5, -0.6], [0.5, 1, 0.5]],
  ['notes', [1.43, 1.9, -S], [0.6, 0.5, 0.12]],
  ['plans', [1.43, 1.48, -S], [0.56, 0.24, 0.1]],
  ['books', [-1.13, 1.25, -S + 0.17], [1.14, 2.6, 0.34]],
  ['music', [-S + 0.25, 0.5, -0.79], [0.5, 1.05, 1.1]],
  ['music', [-S + 0.72, 0.2, -0.98], [0.5, 0.45, 0.5]],
  ['films', [-S, 2.1, 0.2], [0.1, 1.75, 2.9]],
];
