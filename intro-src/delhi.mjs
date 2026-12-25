// Draws the opening's background (Phase 55, spec §16): a Delhi rooftop at dusk, our own art.
//   node intro-src/delhi.mjs   → public/intro/delhi.svg
// One wide picture; phones crop to the middle (x 570–1030), so the person, the cat, the moon and
// Qutub Minar live there. The words sit on the dark wall under y 700.
import { writeFileSync } from 'node:fs';

let seed = 41;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const between = (a, b) => a + rand() * (b - a);
const n = (v) => Number(v.toFixed(1));
const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;

const FAR = '#7d3b69';
const MID = '#43204f';
const NEAR = '#1a0c2b';

const stars = Array.from({ length: 80 }, () => {
  const y = between(0, 380);
  return `<circle cx="${n(between(0, 1600))}" cy="${n(y)}" r="${n(between(0.7, 1.9))}" opacity="${n(between(0.3, 0.95) * (1 - y / 520))}"/>`;
}).join('');

/** A row of flat-roofed houses. */
const row = ({ base, from, to, w: [w1, w2], h: [h1, h2], fill, lit, skip = [] }) => {
  let out = '';
  let windows = '';
  for (let x = from; x < to;) {
    const w = between(w1, w2);
    const h = between(h1, h2);
    const gap = skip.some(([a, b]) => x + w > a && x < b);
    const top = base - (gap ? Math.min(h, h1) : h);
    out += rect(x, top, w + 1, base - top + 40, fill);
    if (!gap && rand() < 0.45) out += rect(x + w * 0.2, top - 9, w * 0.28, 10, fill); // a mumty
    if (!gap && rand() < 0.3) out += rect(x + w * 0.7, top - 22, 2, 22, fill); // an aerial
    if (lit)
      for (let wy = top + 12; wy < base - 8; wy += 17)
        for (let wx = x + 7; wx < x + w - 9; wx += 14)
          if (rand() < lit)
            windows += rect(
              wx,
              wy,
              6,
              8,
              rand() < 0.75 ? '#ffc46b' : '#ff9dc6',
              ` opacity="${n(between(0.55, 1))}"`,
            );
    x += w;
  }
  return out + windows;
};

// Qutub Minar: five storeys, each narrower, with a balcony under the next.
const qutub = (() => {
  const x = 668;
  const levels = [
    [560, 455, 27, 21],
    [455, 380, 20, 16.5],
    [380, 325, 15.5, 13],
    [325, 272, 12, 9.5],
    [272, 232, 9, 7],
  ];
  const body = levels
    .map(([y1, y2, a, b], i) => {
      const ribs = [-0.5, 0, 0.5]
        .map(
          (k) =>
            `<path d="M${n(x + a * k)} ${y1}L${n(x + b * k)} ${y2}" stroke="#5f2a5b" stroke-width="1.6"/>`,
        )
        .join('');
      const balcony = i < 4 ? rect(x - b - 4, y2 - 3, (b + 4) * 2, 6, '#5a2857') : '';
      return `${path(`M${x - a} ${y1}L${x - b} ${y2}H${x + b}L${x + a} ${y1}Z`, '#6b3160')}${ribs}${balcony}`;
    })
    .join('');
  return `${body}${path(`M${x - 6} 232q6-15 12 0Z`, '#6b3160')}${rect(x - 0.8, 212, 1.6, 12, '#6b3160')}`;
})();

// India Gate.
const gate = (() => {
  const x = 330;
  return `<g fill="${FAR}">${path(`M${x - 62} 562V424H${x + 62}V562H${x + 27}V488a27 30 0 0 0-54 0V562Z`, FAR)}${rect(x - 70, 414, 140, 12, FAR)}${rect(x - 48, 400, 96, 15, FAR)}${rect(x - 26, 390, 52, 11, FAR)}</g>`;
})();

// The Lotus Temple: petals, back to front.
const lotus = (() => {
  const x = 1240;
  const petal = (dx, w, h, fill) =>
    path(
      `M${x + dx - w} 562C${x + dx - w * 1.15} ${562 - h * 0.55} ${x + dx - w * 0.35} ${562 - h * 0.9} ${x + dx} ${562 - h}C${x + dx + w * 0.35} ${562 - h * 0.9} ${x + dx + w * 1.15} ${562 - h * 0.55} ${x + dx + w} 562Z`,
      fill,
    );
  return [
    petal(-56, 34, 92, '#8f4672'),
    petal(56, 34, 92, '#8f4672'),
    petal(0, 40, 126, '#a4527a'),
    petal(-86, 34, 60, '#a4527a'),
    petal(86, 34, 60, '#a4527a'),
    petal(-32, 36, 84, '#b86082'),
    petal(32, 36, 84, '#b86082'),
    petal(0, 34, 56, '#cc708a'),
  ].join('');
})();

// Jama Masjid: three domes between two minarets.
const masjid = (() => {
  const dome = (x, r) =>
    path(
      `M${x - r} 520C${x - r * 1.25} ${520 - r * 0.9} ${x - r * 0.3} ${520 - r * 1.35} ${x} ${520 - r * 1.8}C${x + r * 0.3} ${520 - r * 1.35} ${x + r * 1.25} ${520 - r * 0.9} ${x + r} 520Z`,
      FAR,
    );
  const minar = (x) =>
    `${rect(x - 5, 420, 10, 142, FAR)}${rect(x - 8, 448, 16, 5, FAR)}${path(`M${x - 6} 421q6-20 12 0Z`, FAR)}`;
  return `${rect(912, 518, 176, 46, FAR)}${dome(1000, 30)}${dome(950, 21)}${dome(1050, 21)}${minar(906)}${minar(1094)}`;
})();

// The metro: a viaduct with a train that crosses now and then.
const pillars = Array.from({ length: 13 }, (_, i) =>
  rect(20 + i * 130, 590, 15, 70, '#321741'),
).join('');
const coach = (i) =>
  `<g transform="translate(${i * 96} 0)">${rect(0, 0, 92, 22, '#d9cfe6', ' rx="4"')}${rect(0, 14, 92, 4, '#ffcf3f')}${[
    8, 30, 52, 74,
  ]
    .map((x) => rect(x, 4, 12, 8, '#fff2b8'))
    .join('')}</g>`;
const metro = `${pillars}${rect(0, 584, 1600, 9, '#321741')}<g class="train"><g transform="translate(-420 562)">${[0, 1, 2, 3].map(coach).join('')}</g></g>`;

const kite = (x, y, s, a, b, tail) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-16L13 0L0 20L-13 0Z" fill="${a}"/><path d="M0-16L13 0H-13Z" fill="${b}"/><path d="${tail}" fill="none" stroke="#fff1d8" stroke-width="1" opacity=".55"/></g>`;

// ── Our rooftop ─────────────────────────────────────────────────────────────
// The parapet's jaali: a row of cut-outs with the evening coming through.
const jaali = Array.from({ length: 41 }, (_, i) => {
  const x = i * 40 + 4;
  return path(
    `M${x + 16} 652l12 13l-12 13l-12-13Z`,
    '#a4456c',
    ` opacity="${n(between(0.5, 0.8))}"`,
  );
}).join('');

const tank = `<g transform="translate(596 556)">${rect(4, 60, 6, 24, '#0f0719')}${rect(50, 60, 6, 24, '#0f0719')}${rect(-4, 56, 68, 6, '#0f0719')}${path('M2 56V14q0-6 6-6h44q6 0 6 6v42Z', '#241236')}${[18, 28, 38, 48].map((y) => rect(2, y, 56, 3, '#3a2050')).join('')}${path('M18 8q12-10 24 0Z', '#3a2050')}</g>`;
const dish = `<g transform="translate(985 586)">${rect(16, 20, 4, 36, '#0f0719')}${path('M-2 0A26 26 0 0 0 38 30Z', '#4a2a60')}<path d="M18 15L36-4" stroke="#0f0719" stroke-width="3"/><circle cx="37" cy="-5" r="4" fill="#0f0719"/></g>`;
const washing = `<g transform="translate(1090 520)"><path d="M0 120V0M210 120V0" stroke="#0f0719" stroke-width="5"/><path d="M0 8Q105 26 210 8" fill="none" stroke="#0f0719" stroke-width="2"/>${path('M28 14l14-3l12 3l12 10l-7 8l-5-4v34H34V28l-6 4l-7-8Z', '#c2517f')}${path('M92 18h34v46h-13V36l-3 0v28H92Z', '#3c5fa8')}${path('M150 15h40v40q-20 8-40 0Z', '#e0a04c')}</g>`;
const plants = `<g transform="translate(1040 604)">${path('M0 36l4-18h24l4 18Z', '#7a3b2c')}<g stroke="#2f6b4f" stroke-width="5" stroke-linecap="round" fill="none"><path d="M16 18Q10-2-4-6"/><path d="M16 18Q18-6 16-18"/><path d="M16 18Q24 0 36-4"/></g></g>`;

// Someone sitting on the wall with their phone, back to the city, and the cat from the rooms.
const person = `<g transform="translate(792 640)">
<path d="M-30 0C-34-26-28-50-12-58C2-62 14-54 18-40L24-14L52-26C60-29 66-20 60-14L30 4L28 0Z" fill="#26123a"/>
<path d="M24-14L52-26C60-29 66-20 60-14L56 34H42L44-8L26 2Z" fill="#33204d"/>
<path d="M42 30h16l12 6q3 6-3 6H42Z" fill="#fff1d8"/>
<path d="M-12-42C-2-34 10-30 30-34" stroke="#3a2158" stroke-width="10" stroke-linecap="round" fill="none"/>
<circle cx="4" cy="-74" r="16" fill="#8a4a3a"/>
<path d="M-13-70C-18-94 6-100 18-86C22-80 20-76 18-76C8-82-2-80-3-68C-4-60-10-60-13-70Z" fill="#170a22"/>
<circle cx="-12" cy="-88" r="8" fill="#170a22"/>
<rect x="29" y="-48" width="10" height="17" rx="2" transform="rotate(14 34 -40)" fill="#bff4ff"/>
<ellipse class="glow" cx="28" cy="-54" rx="34" ry="30" fill="url(#phone)"/>
</g>`;
const cat = `<g transform="translate(896 640)" fill="#e08a4a">
<path class="tail" d="M20-6C40-6 44 16 34 28" fill="none" stroke="#e08a4a" stroke-width="7" stroke-linecap="round"/>
<path d="M-16 0C-18-22-8-34 4-34C18-34 26-18 24 0Z"/>
<path d="M-18-34L-17-52L-8-45H2L10-52L12-34C12-24-18-24-18-34Z"/>
<path d="M-12-32q3 3 6 0M2-32q3 3 6 0" stroke="#3a1a18" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M2-22l16-3M6-14l17-2" stroke="#b8622c" stroke-width="3" stroke-linecap="round"/>
</g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#120a27"/><stop offset=".25" stop-color="#2d1850"/><stop offset=".42" stop-color="#79356e"/><stop offset=".52" stop-color="#d8646a"/><stop offset=".6" stop-color="#ffb26e"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#ffd9a8" stop-opacity=".5"/><stop offset=".3" stop-color="#ffb59a" stop-opacity=".3"/><stop offset=".6" stop-color="#e58fb0" stop-opacity=".1"/><stop offset="1" stop-color="#ffe9c4" stop-opacity="0"/></radialGradient>
<radialGradient id="phone"><stop stop-color="#9deaff" stop-opacity=".5"/><stop offset="1" stop-color="#9deaff" stop-opacity="0"/></radialGradient>
<linearGradient id="wall" x2="0" y2="1"><stop stop-color="${NEAR}"/><stop offset="1" stop-color="#0a0514"/></linearGradient>
</defs>
<style>.train{animation:t 15s linear 1s infinite}@keyframes t{45%,to{transform:translateX(2100px)}}.tail{transform-origin:20px -6px;animation:w 3.200s ease-in-out infinite}@keyframes w{50%{transform:rotate(-14deg)}}.glow{animation:g 4s ease-in-out infinite}@keyframes g{50%{opacity:.65}}@media(prefers-reduced-motion:reduce){.train{animation:none;transform:translateX(560px)}.tail,.glow{animation:none}}</style>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g fill="#fff6ea">${stars}</g>
<circle cx="880" cy="215" r="270" fill="url(#halo)"/><circle cx="880" cy="215" r="58" fill="#ffe9c4"/><g fill="#f0cfa2" opacity=".7"><circle cx="862" cy="200" r="11"/><circle cx="898" cy="232" r="15"/><circle cx="894" cy="190" r="6"/></g>
${kite(760, 330, 1, '#ff5f8f', '#ffcf3f', 'M0 20Q18 60-6 96T14 190')}${kite(1010, 296, 0.75, '#48c6d8', '#fff1d8', 'M0 20Q-20 70 8 110T0 200')}${kite(430, 250, 0.9, '#ffb547', '#8b5cff', 'M0 20Q22 60 0 110')}
${row({
  base: 562,
  from: 0,
  to: 1600,
  w: [34, 74],
  h: [26, 82],
  fill: FAR,
  lit: 0,
  skip: [
    [240, 420],
    [620, 716],
    [890, 1112],
    [1130, 1350],
  ],
})}
${qutub}${gate}${lotus}${masjid}
${row({ base: 640, from: 0, to: 1600, w: [46, 96], h: [36, 84], fill: MID, lit: 0.3 })}
${metro}
${washing}${plants}${tank}${dish}
<rect y="640" width="1600" height="360" fill="url(#wall)"/>
<rect y="636" width="1600" height="9" fill="#5a2c5c"/>
${jaali}
${rect(0, 686, 1600, 5, '#3a1c48')}
${person}${cat}
</svg>`;

const out = new URL('../public/intro/delhi.svg', import.meta.url);
writeFileSync(out, svg.replace(/\n+/g, '').replace('3.200s', '3.2s'));
console.log('delhi.svg', Math.round(svg.length / 1024), 'kB');
