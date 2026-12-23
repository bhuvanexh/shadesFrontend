// Phase 50–53 shared audio & tactile WebAudio foley engine (0 KB external dependencies).
// Streams 30-second previews from Apple's public India storefront on demand, guarantees one active
// track across Room3D, Night Radio, Quick Builder and Rewind, synthesizes crisp analog foley
// (vinyl needle drop, tape slap, FM static sweep, switch tick), and drives a 60fps `--beat` CSS
// custom property directly on a registered DOM node without React re-renders.

const LOOKUP_URL = 'https://itunes.apple.com/lookup';
const SEARCH_URL = 'https://itunes.apple.com/search';
const CACHE_PREFIX = 'shades_preview_v1:';

const memoryCache = new Map();
const inFlight = new Map();

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const readCachedUrl = (key) => {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const hit = window.sessionStorage?.getItem(CACHE_PREFIX + key);
    if (hit) {
      memoryCache.set(key, hit);
      return hit;
    }
  } catch {
    /* private mode */
  }
  return null;
};

const writeCachedUrl = (key, url) => {
  memoryCache.set(key, url);
  try {
    window.sessionStorage?.setItem(CACHE_PREFIX + key, url);
  } catch {
    /* ignore quota */
  }
};

const artistOf = (track) =>
  String(track?.artist || track?.creator || track?.subtitle || '')
    .split('·')[0]
    .trim();
const payloadOf = (hit, track) => ({
  previewUrl: hit.previewUrl,
  thumbUrl:
    track.thumbUrl ||
    (hit.artworkUrl100 ? hit.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.') : null),
  trackName: hit.trackName || track.title,
  artistName: hit.artistName || track.subtitle,
});

/** Build a clean search query from a catalogue/track object. Pure. */
export const buildPreviewQuery = (track) => {
  if (!track) return '';
  const title = String(track.title || '').trim();
  return [title, artistOf(track)].filter(Boolean).join(' ').trim();
};

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();
/** One title contains the other ("Labon Ko" ~ "Labon Ko (From …)"). Empty never matches. */
const sameTitle = (a, b) => {
  const x = norm(a);
  const y = norm(b);
  return Boolean(x && y) && (x === y || x.includes(y) || y.includes(x));
};

/**
 * The iTunes result that really is this track, or null: never a different song under this title.
 * Prefers a result by the wanted artist. `album` also accepts any song from that album. Pure.
 */
export const pickBestPreview = (
  results = [],
  wantTitle = '',
  { artist = '', album = false } = {},
) => {
  const songs = (results || []).filter((r) => r?.previewUrl);
  if (!norm(wantTitle)) return songs[0] || null;
  const matches = songs.filter(
    (r) => sameTitle(r.trackName, wantTitle) || (album && sameTitle(r.collectionName, wantTitle)),
  );
  const words = norm(artist)
    .split(' ')
    .filter((w) => w.length > 2);
  const byArtist = (r) => words.some((w) => norm(r.artistName).split(' ').includes(w));
  if (words.length) return matches.find(byArtist) || null;
  return matches[0] || null;
};

/**
 * Resolve a playable 30s `.m4a` preview URL (+ high-res cover if missing) for any song/album item.
 * → { previewUrl, thumbUrl, trackName, artistName } or null.
 */
export const resolvePreview = async (track, { fetchImpl = globalThis.fetch } = {}) => {
  if (!track) return null;
  if (track.previewUrl) {
    return {
      previewUrl: track.previewUrl,
      thumbUrl: track.thumbUrl || null,
      trackName: track.title || '',
      artistName: track.subtitle || '',
    };
  }
  if (typeof fetchImpl !== 'function') return null;

  const numericId =
    track.provider === 'itunes' && /^\d{4,15}$/.test(String(track.providerId || ''))
      ? String(track.providerId)
      : null;
  const query = buildPreviewQuery(track);
  const cacheKey = numericId ? `id:${numericId}` : `q:${query.toLowerCase()}`;
  if (!numericId && query.length < 2) return null;

  const cached = readCachedUrl(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      return { previewUrl: cached, thumbUrl: track.thumbUrl || null };
    }
  }
  if (inFlight.has(cacheKey)) return inFlight.get(cacheKey);

  const job = (async () => {
    try {
      if (numericId) {
        const url = `${LOOKUP_URL}?${new URLSearchParams({ id: numericId, entity: 'song', country: 'IN' })}`;
        const res = await fetchImpl(url, { signal: AbortSignal.timeout?.(4500) });
        if (res.ok) {
          const data = await res.json();
          // Looked up by Apple's own id: any song it returns belongs to this track or album.
          const hit = pickBestPreview(data.results);
          if (hit) {
            const payload = payloadOf(hit, track);
            writeCachedUrl(cacheKey, JSON.stringify(payload));
            return payload;
          }
        }
      }
      if (query.length >= 2) {
        const url = `${SEARCH_URL}?${new URLSearchParams({
          term: query,
          entity: 'song',
          country: 'IN',
          limit: '12',
        })}`;
        const res = await fetchImpl(url, { signal: AbortSignal.timeout?.(4500) });
        if (res.ok) {
          const data = await res.json();
          const hit = pickBestPreview(data.results, track.title, {
            artist: artistOf(track),
            album: track.kind === 'album',
          });
          if (hit) {
            const payload = payloadOf(hit, track);
            writeCachedUrl(cacheKey, JSON.stringify(payload));
            return payload;
          }
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, job);
  return job;
};

// ── Synthesized Retro Foley (Web Audio API, 0 KB assets) ────────────────────

let audioCtx = null;
const getCtx = () => {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
};

/** Short mechanical click (switches, roulette ticks, dials). */
export const playTick = () => {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.028);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.032);
  } catch {
    /* audio blocked */
  }
};

/** Crisp paper / masking-tape slap (15s room builder & corkboard sticky notes). */
export const playTapeSlap = () => {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.075);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      const env = (1 - i / len) ** 2.4;
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, t);
    filter.Q.setValueAtTime(1.4, t);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, t);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  } catch {
    /* audio blocked */
  }
};

/** Warm vinyl needle thud + brief surface crackle when dropping the tonearm. */
export const playNeedleDrop = () => {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Soft needle thud
    const osc = ctx.createOscillator();
    const thud = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    thud.gain.setValueAtTime(0.18, t);
    thud.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(thud).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);

    // Sparse vinyl crackle pops
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      d[i] =
        Math.random() > 0.988 ? (Math.random() * 2 - 1) * 0.45 : (Math.random() * 2 - 1) * 0.02;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1800, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.01, t + 0.28);
    noise.connect(hp).connect(g).connect(ctx.destination);
    noise.start(t);
  } catch {
    /* audio blocked */
  }
};

/** Analog FM tuner static sweep when changing Night Radio frequencies or CRT channels. */
export const playStaticSweep = () => {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, t);
    bp.frequency.exponentialRampToValueAtTime(3400, t + 0.14);
    bp.frequency.exponentialRampToValueAtTime(900, t + 0.22);
    bp.Q.setValueAtTime(2.2, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.004, t + 0.22);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t);
  } catch {
    /* audio blocked */
  }
};

// ── Singleton Preview Stream Player + `--beat` CSS Reactive Envelope ────────

const listeners = new Set();
const beatTargets = new Set();
let audioEl = null;
let beatRaf = 0;
let current = {
  status: 'idle', // 'idle' | 'loading' | 'playing' | 'paused' | 'unavailable'
  track: null, // { id, title, subtitle, thumbUrl, source, ... }
  progress: 0,
  muted: false,
};
let playToken = 0;
let onEndedCallback = null;

const emit = () => {
  for (const fn of listeners) fn(current);
};

const setState = (patch) => {
  current = { ...current, ...patch };
  emit();
};

/** Compute a musical 0..1 beat pulse from playback time (works reliably across all CDN streams). */
export const beatAtTime = (sec = 0) => {
  // ~112 BPM groove + sub-harmonic accent so speakers and lamp halos feel alive
  const kick = Math.max(0, Math.sin(sec * Math.PI * 3.73)) ** 4;
  const snare = Math.max(0, Math.sin((sec - 0.26) * Math.PI * 1.865)) ** 6;
  return Math.min(1, +(kick * 0.72 + snare * 0.38).toFixed(3));
};

const stopBeatLoop = () => {
  if (beatRaf) cancelAnimationFrame(beatRaf);
  beatRaf = 0;
  for (const el of beatTargets) el.style?.setProperty('--beat', '0');
};

const startBeatLoop = () => {
  if (beatRaf || prefersReducedMotion()) return;
  const tick = () => {
    if (!audioEl || audioEl.paused || document.hidden || current.status !== 'playing') {
      stopBeatLoop();
      return;
    }
    const v = String(beatAtTime(audioEl.currentTime || 0));
    for (const el of beatTargets) el.style?.setProperty('--beat', v);
    beatRaf = requestAnimationFrame(tick);
  };
  beatRaf = requestAnimationFrame(tick);
};

// Safari only lets an <audio> play after a tap has started it once, and the preview's address arrives
// after a network call, too late for that. So the first play() starts a silent clip inside the tap.
const SILENCE =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let unlocked = false;
const isSilence = () => String(audioEl?.src || '').startsWith('data:');
const unlock = (el) => {
  if (unlocked || !el) return;
  unlocked = true;
  el.src = SILENCE;
  Promise.resolve(el.play?.()).catch(() => {});
};

const ensureAudio = () => {
  if (audioEl || typeof Audio === 'undefined') return audioEl;
  audioEl = new Audio();
  audioEl.preload = 'auto';
  audioEl.volume = 0.82;
  audioEl.addEventListener('timeupdate', () => {
    if (!audioEl.duration || isSilence()) return;
    current = { ...current, progress: Math.min(1, audioEl.currentTime / audioEl.duration) };
    emit();
  });
  audioEl.addEventListener('playing', () => {
    if (isSilence()) return;
    setState({ status: 'playing' });
    startBeatLoop();
  });
  audioEl.addEventListener('pause', () => {
    stopBeatLoop();
    if (current.status === 'playing') setState({ status: 'paused' });
  });
  audioEl.addEventListener('ended', () => {
    if (isSilence()) return;
    stopBeatLoop();
    const cb = onEndedCallback;
    setState({ status: 'idle', progress: 0 });
    cb?.();
  });
  audioEl.addEventListener('error', () => {
    if (isSilence() || !audioEl.getAttribute('src')) return;
    stopBeatLoop();
    setState({ status: 'unavailable', progress: 0 });
  });
  return audioEl;
};

export const trackKeyOf = (track) =>
  track
    ? String(
        track.id ||
          (track.provider && track.providerId ? `${track.provider}:${track.providerId}` : '') ||
          `${track.title || ''}|${track.subtitle || ''}`,
      )
    : '';

export const audioPlayer = {
  getState: () => current,

  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  attachBeatTarget: (el) => {
    if (!el) return () => {};
    beatTargets.add(el);
    if (current.status === 'playing') startBeatLoop();
    return () => {
      beatTargets.delete(el);
      el.style?.setProperty('--beat', '0');
    };
  },

  setOnEnded: (fn) => {
    onEndedCallback = fn;
  },

  setMuted: (muted) => {
    const el = ensureAudio();
    if (el) el.muted = Boolean(muted);
    setState({ muted: Boolean(muted) });
  },

  pause: () => {
    // Also cancels a song that is still loading, so it can't start after the pause.
    playToken += 1;
    audioEl?.pause();
    stopBeatLoop();
    if (current.track) setState({ status: 'paused' });
  },

  stop: () => {
    playToken += 1;
    onEndedCallback = null;
    if (audioEl) {
      audioEl.pause();
      audioEl.removeAttribute('src');
    }
    stopBeatLoop();
    setState({ status: 'idle', track: null, progress: 0 });
  },

  play: async (track, { needle = false, onEnded = null } = {}) => {
    if (!track) return false;
    const el = ensureAudio();
    const key = trackKeyOf(track);
    const same = trackKeyOf(current.track) === key;

    // Already on: asking again never restarts it.
    if (same && (current.status === 'playing' || current.status === 'loading')) {
      if (onEnded) onEndedCallback = onEnded;
      return true;
    }
    const token = ++playToken;
    // Resuming keeps what should happen at the end (the radio's next song).
    if (onEnded || !same) onEndedCallback = onEnded;

    if (needle) playNeedleDrop();

    if (same && current.status === 'paused' && el?.src && !isSilence()) {
      try {
        await el.play();
        return true;
      } catch {
        setState({ status: 'paused' });
        return false;
      }
    }

    unlock(el);
    setState({ status: 'loading', track: { ...track, key }, progress: 0 });
    const resolved = await resolvePreview(track);
    if (token !== playToken) return false;
    if (!resolved?.previewUrl || !el) {
      setState({ status: 'unavailable' });
      return false;
    }

    el.muted = current.muted;
    el.src = resolved.previewUrl;
    el.currentTime = 0;
    setState({
      track: {
        ...track,
        key,
        previewUrl: resolved.previewUrl,
        thumbUrl: track.thumbUrl || resolved.thumbUrl || null,
      },
    });
    try {
      await el.play();
      return true;
    } catch {
      setState({ status: 'paused' });
      return false;
    }
  },

  toggle: async (track, opts = {}) => {
    const key = trackKeyOf(track);
    if (key && trackKeyOf(current.track) === key && current.status === 'playing') {
      audioPlayer.pause();
      return false;
    }
    return audioPlayer.play(track, opts);
  },
};
