// Character scramble for the intro (spec §16): a word dissolves into noise glyphs and resolves,
// left to right, into the next one. `scrambleFrame` is pure; `createScrambler` paints frames into
// a DOM element directly (no React renders per frame).

// Half-width katakana + terminal symbols: the rain-soaked-signage look.
export const GLYPHS = 'ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ01<>/\\|=+*#%&$@?';
const TONES = 4; // noise colours, see .intro-ch.tone-N

const pick = (rand) => GLYPHS[Math.floor(rand() * GLYPHS.length) % GLYPHS.length];

/**
 * Pure. One frame of morphing `from` into `to` at progress t (0..1).
 * → [{ ch, locked, tone }]: locked cells show the final character; the rest are noise.
 *   - the length eases from from.length to to.length over the first two thirds
 *   - target characters lock in left to right over the last two thirds
 *   - spaces never scramble
 *   - early on, some of the old word's characters still flicker through (the stutter)
 */
export const scrambleFrame = (from, to, t, rand = Math.random) => {
  const p = Math.min(1, Math.max(0, t));
  if (p >= 1) return [...to].map((ch) => ({ ch, locked: true, tone: 0 }));
  const src = [...from];
  const dst = [...to];
  const len = Math.round(src.length + (dst.length - src.length) * Math.min(1, p * 1.5));
  const cells = [];
  for (let i = 0; i < len; i += 1) {
    const target = dst[i];
    const lockAt = 0.35 + (0.6 * (i + 1)) / Math.max(1, dst.length);
    if (target !== undefined && (target === ' ' || p >= lockAt)) {
      cells.push({ ch: target, locked: true, tone: 0 });
    } else if (src[i] !== undefined && src[i] !== ' ' && p < 0.3 && rand() < 0.45) {
      cells.push({ ch: src[i], locked: false, tone: Math.floor(rand() * TONES) });
    } else {
      cells.push({ ch: pick(rand), locked: false, tone: Math.floor(rand() * TONES) });
    }
  }
  return cells;
};

/**
 * Paints scramble frames into `el` (a pool of <span class="intro-ch"> cells). Noise is redrawn at
 * `fps` (a jittery ~20 fps reads as a glitch; 60 would read as a blur). Uses requestAnimationFrame,
 * so it stops with the tab hidden and finishes at once on return.
 */
export const createScrambler = (el, { fps = 20 } = {}) => {
  let raf = 0;
  let done = null;
  const cells = [];

  const paint = (frame) => {
    while (cells.length < frame.length) {
      const span = document.createElement('span');
      el.append(span);
      cells.push(span);
    }
    cells.forEach((span, i) => {
      const cell = frame[i];
      if (!cell) {
        span.hidden = true;
        span.textContent = '';
        return;
      }
      span.hidden = false;
      if (span.textContent !== cell.ch) span.textContent = cell.ch;
      const cls = cell.locked ? 'intro-ch' : `intro-ch is-noise tone-${cell.tone}`;
      if (span.className !== cls) span.className = cls;
    });
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    done?.();
    done = null;
  };

  return {
    set: (text) => {
      stop();
      paint(scrambleFrame('', text, 1));
    },
    play: (from, to, ms) =>
      new Promise((resolve) => {
        stop();
        done = resolve;
        const start = performance.now();
        let last = -1;
        const tick = (now) => {
          const elapsed = now - start;
          const t = ms > 0 ? elapsed / ms : 1;
          const frameNo = Math.floor(elapsed / (1000 / fps));
          if (frameNo !== last || t >= 1) {
            last = frameNo;
            paint(scrambleFrame(from, to, t));
          }
          if (t < 1) raf = requestAnimationFrame(tick);
          else {
            raf = 0;
            done = null;
            resolve();
          }
        };
        raf = requestAnimationFrame(tick);
      }),
    stop,
  };
};
