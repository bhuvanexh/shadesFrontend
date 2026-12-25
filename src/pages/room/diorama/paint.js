import { CanvasTexture, SRGBColorSpace } from 'three';
import { coverCrop } from './contents';

// Everything flat in the room is drawn here on a canvas: our own art, no image files. Two sheets keep
// the graphics chip's work small: `surfaces` (floor, wood, rug…) is painted once; `art` holds what is
// the person's own (covers, notes, the monitor) and is repainted as covers arrive.

const DISPLAY = 'Rajdhani, sans-serif';
const TEXT = 'Inter, sans-serif';

/** Repeatable randomness, so a room looks the same every time. */
export const seeded = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};
export const hash = (text) => {
  let h = 7;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
};

const sheet = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
export const textureOf = (canvas, { mips = true } = {}) => {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.generateMipmaps = mips;
  if (mips) t.anisotropy = 4;
  return t;
};

/** Draws words in lines no wider than `max`; at most `lines`, the last one cut with "…". */
const words = (g, text, x, y, max, lead, lines = 3) => {
  const out = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && g.measureText(`${line} ${word}`).width > max) {
      out.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  out.push(line);
  const shown = out.slice(0, lines);
  shown.forEach((l, i) => {
    let t = i === lines - 1 && out.length > lines ? `${l}…` : l;
    while (g.measureText(t).width > max && t.length > 2) t = `${t.slice(0, -2).trimEnd()}…`;
    g.fillText(t, x, y + i * lead);
  });
  return shown.length;
};

// ── Surfaces ───────────────────────────────────────────────────────────────
export const SURFACE = { w: 2048, h: 1024 };
/** Where each surface sits on the sheet, in px. `plain` is white: the colour comes from the shape. */
export const CELLS = {
  floor: [0, 0, 1024, 1024],
  rug: [1024, 0, 512, 700],
  wood: [1536, 0, 512, 512],
  weave: [1536, 512, 256, 256],
  carrom: [1792, 512, 256, 256],
  knit: [1024, 700, 512, 324],
  plain: [1536, 768, 128, 128],
};

export const paintSurfaces = (rug) => {
  const [c, g] = sheet(SURFACE.w, SURFACE.h);
  const rnd = seeded(4242);
  const cell = (id, draw) => {
    const [x, y, w, h] = CELLS[id];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    draw(w, h);
    g.restore();
  };
  const grain = (w, h, base, dark, planks) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const ph = h / planks;
    for (let p = 0; p < planks; p += 1) {
      g.globalAlpha = 0.04 + rnd() * 0.22;
      g.fillStyle = dark;
      g.fillRect(0, p * ph, w, ph);
      g.strokeStyle = dark;
      g.lineWidth = 1.4;
      g.globalAlpha = 0.16;
      for (let i = 0; i < ph / 5; i += 1) {
        const y = p * ph + rnd() * ph;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + rnd() * 9 - 4, w * 0.6, y + rnd() * 9 - 4, w, y);
        g.stroke();
      }
      if (planks > 1) {
        g.globalAlpha = 0.5;
        g.fillStyle = '#1a0d0a';
        g.fillRect(0, p * ph, w, 2.5);
        for (let k = 0; k < 2; k += 1) g.fillRect(rnd() * w, p * ph, 2.5, ph);
      }
    }
    g.globalAlpha = 1;
  };

  g.fillStyle = '#fff';
  g.fillRect(0, 0, SURFACE.w, SURFACE.h);
  cell('floor', (w, h) => grain(w, h, '#b27446', '#4a2513', 10));
  cell('wood', (w, h) => grain(w, h, '#96603d', '#43230f', 1));
  cell('rug', (w, h) => {
    g.fillStyle = rug.base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = rug.trim;
    g.lineWidth = 8;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = rug.band;
    g.lineWidth = 24;
    g.strokeRect(50, 50, w - 100, h - 100);
    g.save();
    g.translate(w / 2, h / 2);
    [rug.band, rug.pop, rug.trim, rug.band, rug.base].forEach((col, i) => {
      const k = 5 - i;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, -56 * k);
      g.lineTo(37 * k, 0);
      g.lineTo(0, 56 * k);
      g.lineTo(-37 * k, 0);
      g.fill();
    });
    g.restore();
    g.fillStyle = rug.trim;
    for (let i = 0; i < 10; i += 1)
      for (const x of [90, w - 90]) {
        g.save();
        g.translate(x, 92 + i * 57);
        g.rotate(Math.PI / 4);
        g.fillRect(-8, -8, 16, 16);
        g.restore();
      }
    g.fillStyle = '#00000014';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.6);
  });
  cell('weave', (w, h) => {
    g.fillStyle = '#d6a06a';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16)
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = (y / 16) % 2 ? '#b57d49' : '#e8bd88';
        g.fillRect(x + ((y / 16) % 2) * 16, y, 15, 14);
      }
  });
  cell('carrom', (w, h) => {
    g.fillStyle = '#5a2f1a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9c08a';
    g.fillRect(18, 18, w - 36, h - 36);
    g.strokeStyle = '#7a2f22';
    g.lineWidth = 3;
    g.strokeRect(52, 52, w - 104, h - 104);
    g.beginPath();
    g.arc(w / 2, h / 2, 30, 0, 7);
    g.stroke();
    g.fillStyle = '#c0392b';
    g.beginPath();
    g.arc(w / 2, h / 2, 9, 0, 7);
    g.fill();
    g.fillStyle = '#1d120c';
    for (const [x, y] of [
      [30, 30],
      [w - 30, 30],
      [30, h - 30],
      [w - 30, h - 30],
    ]) {
      g.beginPath();
      g.arc(x, y, 13, 0, 7);
      g.fill();
    }
  });
  cell('knit', (w, h) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#00000020';
    g.lineWidth = 5;
    for (let x = 0; x < w; x += 22)
      for (let y = -10; y < h; y += 16) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 11, y + 11);
        g.lineTo(x + 22, y);
        g.stroke();
      }
  });
  return textureOf(c);
};

/** Plaster: white, darker towards the corner and the floor, with a deeper band below a rail. */
export const paintWall = () => {
  const [c, g] = sheet(512, 512);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#00000030';
  g.fillRect(0, 372, 512, 140);
  g.fillStyle = '#0000001a';
  for (let x = 0; x < 512; x += 32) g.fillRect(x, 378, 2, 134);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 366, 512, 8);
  g.fillStyle = '#00000040';
  g.fillRect(0, 374, 512, 3);
  let r = g.createLinearGradient(0, 0, 512, 0);
  r.addColorStop(0, '#000a');
  r.addColorStop(0.1, '#0005');
  r.addColorStop(0.3, '#0000');
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 512);
  r = g.createLinearGradient(0, 512, 0, 400);
  r.addColorStop(0, '#0009');
  r.addColorStop(1, '#0000');
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 512);
  return textureOf(c);
};

/** A soft rounded dark patch: what a thing standing on the floor does to the light under it. */
export const paintBlob = () => {
  const [c, g] = sheet(128, 128);
  g.shadowColor = '#000';
  g.shadowBlur = 26;
  g.shadowOffsetX = 256;
  g.beginPath();
  g.roundRect(-256 + 30, 30, 68, 68, 12);
  g.fill();
  return textureOf(c);
};

/** The patch and the shaft of light a window throws. Left half: panes. Right half: a fading beam. */
export const paintBeam = () => {
  const [c, g] = sheet(512, 256);
  g.filter = 'blur(7px)';
  g.fillStyle = '#fff';
  for (const [x, y, w, h] of [
    [34, 24, 88, 92],
    [134, 24, 88, 92],
    [34, 130, 88, 102],
    [134, 130, 88, 102],
  ])
    g.fillRect(x, y, w, h);
  g.filter = 'none';
  const r = g.createLinearGradient(256, 0, 256, 256);
  r.addColorStop(0, '#ffffffb0');
  r.addColorStop(0.55, '#ffffff38');
  r.addColorStop(1, '#fff0');
  g.fillStyle = r;
  g.fillRect(262, 0, 250, 256);
  g.globalCompositeOperation = 'destination-in';
  const e = g.createLinearGradient(262, 0, 512, 0);
  e.addColorStop(0, '#fff0');
  e.addColorStop(0.2, '#fff');
  e.addColorStop(0.8, '#fff');
  e.addColorStop(1, '#fff0');
  const [c2, g2] = sheet(512, 256);
  g2.fillStyle = '#fff';
  g2.fillRect(0, 0, 256, 256);
  g2.fillStyle = e;
  g2.fillRect(256, 0, 256, 256);
  g.drawImage(c2, 0, 0);
  return textureOf(c, { mips: false });
};

/** Delhi through the window: far towers, a minaret, a dome and an arch. */
export const paintView = (mood) => {
  const [c, g] = sheet(512, 576);
  const [w, h] = [512, 576];
  const rnd = seeded(77);
  const S = {
    night: ['#141a4a', '#6a3a7c', '#0b0d26', '#ffd27a'],
    gold: ['#ffcf8a', '#ff9a76', '#8d4a5e', '#fff0c4'],
    rain: ['#23424f', '#5f8b90', '#122731', '#ffd9a0'],
  }[mood];
  let r = g.createLinearGradient(0, 0, 0, h);
  r.addColorStop(0, S[0]);
  r.addColorStop(0.85, S[1]);
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
  if (mood === 'night') {
    g.fillStyle = '#fff';
    for (let i = 0; i < 60; i += 1) {
      g.globalAlpha = 0.3 + rnd() * 0.7;
      g.fillRect(rnd() * w, rnd() * h * 0.6, 2.4, 2.4);
    }
  }
  g.globalAlpha = 1;
  if (mood !== 'rain') {
    r = g.createRadialGradient(360, 150, 24, 360, 150, 150);
    r.addColorStop(0, mood === 'night' ? '#fff3d6' : '#fffbe6');
    r.addColorStop(0.27, mood === 'night' ? '#fff3d6' : '#fffbe6');
    r.addColorStop(0.3, '#ffe9b855');
    r.addColorStop(1, '#ffe9b800');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = S[2];
  g.globalAlpha = 0.5;
  for (let x = 0; x < w; x += 42) {
    const bh = 70 + rnd() * 120;
    g.fillRect(x, h - 60 - bh, 32, bh + 70);
  }
  g.globalAlpha = 1;
  g.beginPath();
  g.moveTo(76, h);
  g.lineTo(84, 240);
  g.lineTo(100, 240);
  g.lineTo(108, h);
  g.fill();
  for (const y of [288, 352, 424]) g.fillRect(74, y, 36, 7);
  g.beginPath();
  g.arc(92, 240, 10, Math.PI, 0);
  g.fill();
  g.beginPath();
  g.arc(240, 448, 60, Math.PI, 0);
  g.arc(176, 462, 21, Math.PI, 0);
  g.arc(306, 462, 21, Math.PI, 0);
  g.fill();
  g.fillRect(172, 446, 136, 140);
  g.fillRect(237, 368, 6, 32);
  g.fillRect(376, 416, 96, 170);
  g.fillStyle = S[1];
  g.beginPath();
  g.moveTo(404, h);
  g.lineTo(404, 490);
  g.arc(424, 490, 20, Math.PI, 0);
  g.lineTo(444, h);
  g.fill();
  g.fillStyle = S[3];
  for (let i = 0; i < 44; i += 1) {
    g.globalAlpha = 0.5 + rnd() * 0.5;
    g.fillRect(Math.floor(rnd() * 64) * 8, h - 46 - rnd() * 140, 4, 6);
  }
  if (mood === 'rain') {
    g.strokeStyle = '#d8f2f5';
    g.fillStyle = '#e8fbff';
    g.lineWidth = 1.8;
    for (let i = 0; i < 80; i += 1) {
      g.globalAlpha = 0.12 + rnd() * 0.35;
      const x = rnd() * w;
      const y = rnd() * h;
      const l = 16 + rnd() * 56;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 2, y + l);
      g.stroke();
      g.beginPath();
      g.arc(x - 2, y + l, 3, 0, 7);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  return textureOf(c, { mips: false });
};

/** The name in neon (white core, coloured halo); black is see-through because it is added as light. */
export const paintNeon = (name, colour) => {
  const [c, g] = sheet(1024, 220);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let size = 132;
  do {
    size -= 4;
    g.font = `700 ${size}px ${DISPLAY}`;
  } while (g.measureText(name).width > 900 && size > 40);
  g.shadowColor = colour;
  g.fillStyle = colour;
  for (const b of [50, 26, 12]) {
    g.shadowBlur = b;
    g.fillText(name, 512, 112);
  }
  g.shadowBlur = 0;
  g.fillStyle = '#fff0f6';
  g.fillText(name, 512, 112);
  return textureOf(c);
};

// ── Covers, notes and the monitor ──────────────────────────────────────────
const PALETTES = [
  ['#101a3a', '#f2b84b', '#e2543f', '#fff8ea'],
  ['#0f3b3a', '#e9dcb8', '#f2603c', '#fff8ea'],
  ['#f2c14e', '#d1495b', '#22304f', '#22182c'],
  ['#1b4f9c', '#f7ede0', '#ff8fa3', '#fff8ea'],
  ['#e8663f', '#fbe3b9', '#3a1d3f', '#22182c'],
  ['#2a173f', '#c6f06a', '#8f6bd8', '#fff8ea'],
  ['#b3202c', '#f8d9a0', '#141017', '#fff8ea'],
];

/** A cover drawn from the title, for anything without a picture (and while one loads). */
const drawnCover = (g, { x, y, w, h }, { title, subtitle }) => {
  const n = hash(title);
  const [bg, a, b, ink] = PALETTES[n % PALETTES.length];
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const cx = w * 0.5;
  const cy = h * 0.36;
  const s = Math.min(w, h * 0.7) * 0.34;
  if (n % 4 === 0) {
    for (let k = 5; k > 0; k -= 1) {
      g.fillStyle = k % 2 ? a : b;
      g.beginPath();
      g.arc(cx, cy, (s * k) / 5, 0, 7);
      g.fill();
    }
  } else if (n % 4 === 1) {
    for (let k = 0; k < 5; k += 1) {
      g.fillStyle = k % 2 ? a : b;
      g.fillRect(w * 0.12, h * 0.12 + k * h * 0.09, w * 0.76, h * 0.045);
    }
  } else if (n % 4 === 2) {
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(w * 0.1, h * 0.58);
    g.lineTo(cx, h * 0.14);
    g.lineTo(w * 0.9, h * 0.58);
    g.fill();
    g.fillStyle = b;
    g.beginPath();
    g.arc(w * 0.72, h * 0.18, s * 0.34, 0, 7);
    g.fill();
  } else {
    g.fillStyle = a;
    for (let i = 0; i < 7; i += 1) {
      g.beginPath();
      g.moveTo(cx, h * 0.6);
      g.lineTo(w * (-0.2 + i * 0.22), 0);
      g.lineTo(w * (-0.1 + i * 0.22), 0);
      g.fill();
    }
    g.fillStyle = b;
    g.beginPath();
    g.arc(cx, h * 0.42, s * 0.5, 0, 7);
    g.fill();
  }
  const pad = w * 0.07;
  g.fillStyle = bg;
  g.fillRect(0, h * 0.62, w, h * 0.38);
  g.fillStyle = ink;
  g.textBaseline = 'top';
  const size = Math.round(Math.min(w * 0.135, h * 0.115));
  g.font = `700 ${size}px ${DISPLAY}`;
  const lines = words(g, title, pad, h * 0.645, w - pad * 2, size * 0.92, 2);
  g.font = `500 ${Math.round(size * 0.44)}px ${TEXT}`;
  words(g, subtitle || '', pad, h * 0.655 + lines * size * 0.92, w - pad * 2, size * 0.5, 1);
  g.restore();
};

const NOTE = { yellow: '#ffe37a', pink: '#ff9fc6', cyan: '#9fe8ff', lime: '#c9f58a' };

export const drawNotes = (g, { x, y, w, h }, notes, empty) => {
  const rnd = seeded(9);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  g.fillStyle = '#c08a55';
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.45;
  for (let i = 0; i < 1800; i += 1) {
    g.fillStyle = rnd() > 0.5 ? '#8f5f36' : '#dcab74';
    g.fillRect(rnd() * w, rnd() * h, 3, 2);
  }
  g.globalAlpha = 1;
  const shown = notes.length ? notes : [{ text: empty, authorName: '', color: 'yellow' }];
  const spots =
    shown.length === 1
      ? [[0.5, 0.5]]
      : [
          [0.27, 0.27],
          [0.73, 0.25],
          [0.28, 0.74],
          [0.74, 0.72],
        ];
  shown.slice(0, 4).forEach((n, i) => {
    const s = w * (shown.length === 1 ? 0.27 : 0.19);
    g.save();
    g.translate(w * spots[i][0], h * spots[i][1]);
    g.rotate([-0.06, 0.05, 0.04, -0.05][i]);
    g.shadowColor = '#0008';
    g.shadowBlur = 12;
    g.shadowOffsetY = 5;
    g.fillStyle = NOTE[n.color] || NOTE.yellow;
    g.fillRect(-s, -s * 0.88, s * 2, s * 1.76);
    g.shadowColor = 'transparent';
    g.fillStyle = '#2a1c2e';
    g.textBaseline = 'top';
    g.font = `700 ${Math.round(s * 0.34)}px ${DISPLAY}`;
    words(g, n.text, -s * 0.84, -s * 0.66, s * 1.68, s * 0.33, 4);
    if (n.authorName) {
      g.font = `500 ${Math.round(s * 0.19)}px ${TEXT}`;
      words(g, n.authorName, -s * 0.84, s * 0.6, s * 1.68, 20, 1);
    }
    g.fillStyle = '#e2384d';
    g.beginPath();
    g.arc(0, -s * 0.84, s * 0.09, 0, 7);
    g.fill();
    g.restore();
  });
  g.restore();
};

export const drawScreen = (g, { x, y, w, h }, { small, big, foot }) => {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  const r = g.createLinearGradient(0, 0, w, h);
  r.addColorStop(0, '#1d3f8f');
  r.addColorStop(1, '#6b2f8e');
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
  g.textBaseline = 'top';
  g.fillStyle = '#fff';
  g.font = `500 ${h * 0.075}px ${TEXT}`;
  g.fillText(small, w * 0.07, h * 0.14);
  g.font = `700 ${h * 0.18}px ${DISPLAY}`;
  words(g, big, w * 0.07, h * 0.27, w * 0.86, h * 0.17, 2);
  g.fillStyle = '#ffd9a0';
  g.font = `500 ${h * 0.085}px ${TEXT}`;
  g.fillText(foot || '', w * 0.07, h * 0.75);
  g.restore();
};

/** Our own wordless art, for frames and sleeves nobody's favourite fills. */
export const drawPrint = (g, { x, y, w, h }, n) => {
  const [bg, a, b] = [
    ['#f3dcb8', '#d9583f', '#24476b'],
    ['#1f3d5c', '#f2b84b', '#f3ead9'],
    ['#e9b7a0', '#8a3b52', '#fff3df'],
    ['#23504a', '#f0d9a6', '#ee7f56'],
    ['#efe3cf', '#2f7f79', '#e8a23d'],
    ['#5a2f5f', '#f4a6b7', '#f7d58b'],
    ['#d8643f', '#fbe6c2', '#3a2140'],
  ][n % 7];
  const round = (cx, cy, r, c, from = 0, to = 7) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(cx * w, cy * h, r * w, from, to);
    g.fill();
  };
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (n % 7 === 0) {
    // Three arches and a sun
    round(0.68, 0.24, 0.13, a);
    [0.4, 0.29, 0.18].forEach((r, i) => {
      g.fillStyle = i % 2 ? bg : b;
      g.beginPath();
      g.arc(w * 0.46, h * 0.62, r * w, Math.PI, 0);
      g.lineTo((0.46 + r) * w, h);
      g.lineTo((0.46 - r) * w, h);
      g.fill();
    });
  } else if (n % 7 === 1) {
    // A moon over water
    round(0.5, 0.32, 0.25, a);
    for (let i = 0; i < 7; i += 1) {
      g.fillStyle = b;
      g.globalAlpha = 1 - i * 0.11;
      g.fillRect(w * (0.16 + i * 0.03), h * (0.6 + i * 0.05), w * (0.68 - i * 0.06), h * 0.016);
    }
  } else if (n % 7 === 2) {
    // A lotus
    for (let i = -3; i <= 3; i += 1) {
      g.save();
      g.translate(w * 0.5, h * 0.66);
      g.rotate(i * 0.36);
      g.fillStyle = i % 2 ? b : a;
      g.beginPath();
      g.ellipse(0, -h * 0.17, w * 0.085, h * 0.17, 0, 0, 7);
      g.fill();
      g.restore();
    }
    round(0.5, 0.72, 0.34, a, 0, Math.PI);
  } else if (n % 7 === 3) {
    // Hills
    round(0.3, 0.28, 0.13, b);
    [
      [0.75, 0.86, 0.62, a],
      [0.2, 0.98, 0.56, b],
      [0.85, 1.12, 0.62, bg],
    ].forEach(([cx, cy, r, c]) => round(cx, cy, r, c));
  } else if (n % 7 === 4) {
    // Tiles
    for (let i = 0; i < 3; i += 1)
      for (let j = 0; j < 4; j += 1)
        round(
          0.22 + i * 0.28 + ((i + j) % 2 ? 0.1 : -0.1),
          0.16 + j * 0.225,
          0.13,
          (i + j) % 3 ? a : b,
          (i + j) % 2 ? Math.PI / 2 : -Math.PI / 2,
          (i + j) % 2 ? Math.PI * 1.5 : Math.PI / 2,
        );
  } else if (n % 7 === 5) {
    for (let i = 7; i > 0; i -= 1) round(0.5, 0.46, i * 0.058, i % 2 ? a : b);
  } else {
    // A kite and its string
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(w * 0.62, h * 0.12);
    g.lineTo(w * 0.86, h * 0.33);
    g.lineTo(w * 0.62, h * 0.54);
    g.lineTo(w * 0.38, h * 0.33);
    g.fill();
    g.fillStyle = b;
    g.fillRect(w * 0.61, h * 0.12, w * 0.02, h * 0.42);
    g.strokeStyle = b;
    g.lineWidth = w * 0.012;
    g.beginPath();
    g.moveTo(w * 0.62, h * 0.54);
    g.bezierCurveTo(w * 0.7, h * 0.75, w * 0.2, h * 0.7, w * 0.26, h);
    g.stroke();
  }
  g.restore();
};

/** "Add" card in your own empty spots. */
export const drawAdd = (g, { x, y, w, h }, label) => {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#f4e8d6';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a5a80';
  g.lineWidth = w * 0.02;
  g.setLineDash([w * 0.06, w * 0.045]);
  g.strokeRect(w * 0.07, w * 0.07, w * 0.86, h - w * 0.14);
  g.setLineDash([]);
  g.lineCap = 'round';
  g.lineWidth = w * 0.05;
  g.beginPath();
  g.moveTo(w / 2, h * 0.32);
  g.lineTo(w / 2, h * 0.32 + w * 0.26);
  g.moveTo(w / 2 - w * 0.13, h * 0.32 + w * 0.13);
  g.lineTo(w / 2 + w * 0.13, h * 0.32 + w * 0.13);
  g.stroke();
  g.fillStyle = '#4b3252';
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.font = `700 ${w * 0.15}px ${DISPLAY}`;
  g.fillText(label, w / 2, h * 0.66);
  g.restore();
};

const images = new Map();
const imageFrom = (src) =>
  new Promise((done) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.referrerPolicy = 'no-referrer';
    im.decoding = 'async';
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = src;
  });
/**
 * The same picture past the browser's cache. TMDb allows cross-origin reads only when the request asks
 * for them and doesn't tell caches so (no `Vary`), so a poster first seen in a plain <img> (a person's
 * preview, a rail) sits in the cache in a form the graphics chip may not read (Phase 55).
 */
const pastTheCache = async (url) => {
  try {
    const res = await fetch(url, { cache: 'reload', mode: 'cors', referrerPolicy: 'no-referrer' });
    if (!res.ok) return null;
    const href = URL.createObjectURL(await res.blob());
    const im = await imageFrom(href);
    URL.revokeObjectURL(href);
    return im;
  } catch {
    return null;
  }
};
/** A cover image the graphics chip may read (every cover host we use allows it), or null. */
export const loadCover = (url) => {
  if (!images.has(url))
    images.set(
      url,
      imageFrom(url).then((im) => im || pastTheCache(url)),
    );
  return images.get(url);
};

/**
 * Paints one cover now (drawn from its title) and its real picture when it arrives.
 * → a promise that says whether the picture replaced the drawing.
 */
export const drawCover = (g, rect, item) => {
  drawnCover(g, rect, item);
  if (!item.thumbUrl) return Promise.resolve(false);
  return loadCover(item.thumbUrl).then((im) => {
    if (!im) return false;
    const { sx, sy, sw, sh } = coverCrop(im.naturalWidth, im.naturalHeight, rect.w, rect.h);
    g.drawImage(im, sx, sy, sw, sh, rect.x, rect.y, rect.w, rect.h);
    return true;
  });
};
