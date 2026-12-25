// The picture of your room that goes into a story (Phase 55, spec §11): made on the phone from the room
// itself, never uploaded. `shoot(w, h, insets)` is the engine's snapshot.

const W = 1080;
const H = 1920;
/** The part of the picture the room may use: words go above and below it. */
const insetsFor = (rows) => ({ top: 320, bottom: 200 + rows * 88, side: 70 });

const LOOK = {
  night: {
    sky: ['#55306f', '#281841', '#0f0a1a'],
    ink: '#fff6ea',
    dim: '#cfc3d6',
    chip: '#ffffff1a',
    pop: '#ff7ab4',
  },
  gold: {
    sky: ['#ffdcaa', '#f4a980', '#b8627a'],
    ink: '#32131f',
    dim: '#5f3544',
    chip: '#fff3e2a6',
    pop: '#a81f52',
  },
  rain: {
    sky: ['#2f6470', '#183641', '#0a1720'],
    ink: '#fff6ea',
    dim: '#b9d2d6',
    chip: '#ffffff1a',
    pop: '#ffc06a',
  },
};

/** Their #1s, one line each: [{ label, title }]. Pure. */
export const cardLines = (room) =>
  [
    ['On repeat', room.music[0]?.title || room.names.music[0]],
    ['Favourite film', room.films[0]?.title || room.names.films[0]],
    ['Favourite book', room.books[0]?.title || room.names.books[0]],
  ]
    .filter(([, title]) => title)
    .map(([label, title]) => ({ label, title }));

const fit = (g, text, max) => {
  if (g.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 2 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1).trimEnd();
  return `${t}…`;
};

/** → a canvas, or null when the room can't be drawn (no WebGL). */
export const drawRoomCard = ({ shoot, username, mood, lines, host }) => {
  const rows = lines.slice(0, 3);
  const shot = shoot(W, H, insetsFor(rows.length));
  if (!shot) return null;
  const look = LOOK[mood] || LOOK.night;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const sky = g.createRadialGradient(W / 2, H * 0.46, 0, W / 2, H * 0.46, H * 0.62);
  look.sky.forEach((colour, i) => sky.addColorStop([0, 0.5, 1][i], colour));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.drawImage(shot, 0, 0);

  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = look.ink;
  let size = 112;
  const name = `@${username}`;
  do {
    size -= 4;
    g.font = `700 ${size}px Rajdhani, sans-serif`;
  } while (g.measureText(name).width > W - 140 && size > 48);
  g.fillText(name, W / 2, 246);
  g.fillStyle = look.dim;
  g.font = '500 36px Inter, sans-serif';
  g.fillText('this is what my taste looks like', W / 2, 306);

  // Their #1s, as rows on one card.
  const [x, rowH] = [90, 88];
  const y = H - 200 - rows.length * rowH;
  if (rows.length) {
    g.fillStyle = look.chip;
    g.beginPath();
    g.roundRect(x, y, W - x * 2, rows.length * rowH + 16, 36);
    g.fill();
  }
  rows.forEach(({ label, title }, i) => {
    const base = y + 8 + rowH * i + 55;
    g.textAlign = 'left';
    g.fillStyle = look.dim;
    g.font = '500 28px Inter, sans-serif';
    g.fillText(label, x + 40, base);
    g.textAlign = 'right';
    g.fillStyle = look.ink;
    g.font = '700 42px Rajdhani, sans-serif';
    g.fillText(fit(g, title, W - x * 2 - 330), W - x - 40, base + 2);
  });

  g.textAlign = 'center';
  g.fillStyle = look.pop;
  g.font = '700 46px Rajdhani, sans-serif';
  g.fillText('make yours in 15 seconds', W / 2, H - 112);
  g.fillStyle = look.dim;
  g.font = '500 30px Inter, sans-serif';
  g.fillText(`${host}/build`, W / 2, H - 64);
  return c;
};
