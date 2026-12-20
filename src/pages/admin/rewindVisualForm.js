// Admin → Rewind visuals (Phase 44): the form for each template, and the body it sends. Pure; the
// server checks everything again (backend services/rewind/visuals.js).

export const TEMPLATE_LABEL = Object.freeze({
  poster: 'Poster (films)',
  record: 'Record: cassette, CD or phone (songs)',
  book: 'Book opening (books)',
  ticker: 'Number counting up',
  metro: 'Metro line drawing itself',
  scoreboard: 'Scoreboard (sport)',
  tv: 'TV switching on',
  headline: 'Newspaper front page',
  calendar: 'Calendar date',
  launch: 'Launch: countdown or unboxing',
  device: 'Screen of the era',
  sticker: 'Meme sticker (GIF)',
  remember: 'Remember (losses and tragedies)',
});

const select = (key, label, options) => ({ key, label, type: 'select', options });
const field = (key, label, placeholder = '', type = 'text') => ({ key, label, placeholder, type });

export const METRO_LINES = [
  'red',
  'yellow',
  'blue',
  'green',
  'violet',
  'pink',
  'magenta',
  'grey',
  'orange',
  'aqua',
];

export const TEMPLATE_FIELDS = Object.freeze({
  ticker: [
    field('from', 'From', '0', 'number'),
    field('to', 'To', '100000', 'number'),
    field('unit', 'Unit', '₹ or “episodes”'),
    field('label', 'Label', 'Tata Nano · announced price'),
  ],
  metro: [
    select('line', 'Line', METRO_LINES),
    field('stations', 'Stations (2–5, commas)', 'Shahdara, Jhilmil, Dilshad Garden'),
  ],
  scoreboard: [
    field('left', 'Left', 'India'),
    field('right', 'Right', 'Australia'),
    field('score', 'Score', '143'),
    select('effect', 'Effect', ['none', 'sandstorm', 'confetti', 'rain']),
  ],
  tv: [
    field('channel', 'Channel', 'Sony'),
    field('show', 'Show', 'CID'),
    field('date', 'Date', 'YYYY-MM-DD'),
  ],
  headline: [
    field('headline', 'Headline', '≤ 60 characters'),
    field('dateline', 'Dateline', 'New Delhi · 19 March 1998'),
  ],
  poster: [field('tagline', 'Tagline', 'Two Anjalis. One Diwali.')],
  record: [],
  book: [field('quote', 'Line on the page (your own words)', '≤ 80 characters')],
  calendar: [
    field('date', 'Date', 'YYYY-MM-DD'),
    field('label', 'Label', 'Sheila Dikshit takes office'),
  ],
  launch: [
    field('label', 'Label', 'Hyundai Santro · India debut'),
    select('effect', 'Effect', ['unbox', 'countdown']),
  ],
  device: [
    select('device', 'Device', ['desktop', 'nokia', 'videocall', 'smartphone']),
    field('text', 'Text on screen'),
  ],
  remember: [],
  sticker: [field('caption', 'Caption', 'Whisk until your arm gives up')],
});

/** The form values for a template, keeping what still applies from before (stations as text). */
export const paramsFor = (template, prev = {}) => {
  const out = {};
  for (const f of TEMPLATE_FIELDS[template] || []) {
    const v = prev?.[f.key];
    if (v == null) continue;
    out[f.key] = Array.isArray(v) ? v.join(', ') : String(v);
  }
  return out;
};

const typed = (template, params) => {
  const out = {};
  for (const f of TEMPLATE_FIELDS[template] || []) {
    const raw = params?.[f.key];
    if (raw == null || raw === '') continue;
    if (f.key === 'stations')
      out.stations = String(raw)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    else if (f.type === 'number') out[f.key] = Number(String(raw).replace(/[^\d.]/g, ''));
    else out[f.key] = String(raw).trim();
  }
  return out;
};

/** PATCH body: the image is kept by sending its page link again; null removes it. */
export const visualBody = ({ template, params, image = null, youtube = '', quiet = false }) => {
  if (quiet)
    return { template: 'remember', params: {}, commonsUrl: null, giphyUrl: null, youtubeUrl: null };
  return {
    template,
    params: typed(template, params),
    commonsUrl: image?.source === 'commons' ? image.pageUrl : null,
    giphyUrl: image?.source === 'giphy' ? image.pageUrl : null,
    youtubeUrl: youtube?.trim() || null,
  };
};
