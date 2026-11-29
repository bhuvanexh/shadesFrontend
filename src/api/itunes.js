// Apple's catalogue, searched from the browser (Phase 12b, spec §5.2). Apple allows about 20
// searches a minute per IP and answers browsers directly, so each person searches with their own
// allowance and our server never does. This client keeps well under that and steps aside quietly:
//   - at most MAX_PER_MINUTE calls in any minute, one at a time, answers remembered
//   - refused or failed (403/429/network): rest for a minute; the picker uses MusicBrainz meanwhile
// Results are suggestions only: when someone picks one, our server looks the id up at Apple
// itself, so saved titles and covers never come from the browser.

const SEARCH = 'https://itunes.apple.com/search';
const ENTITY = { song: 'song', album: 'album', artist: 'musicArtist' };
export const MAX_PER_MINUTE = 12;
const REST_MS = 60_000;
const TIMEOUT_MS = 4000;
const KEEP = 150;

const yearOf = (date) => {
  const y = Number(String(date || '').slice(0, 4));
  return y > 1000 && y < 3000 ? y : null;
};
const artwork = (url, size = 300) =>
  url ? url.replace(/\/\d+x\d+(bb)?\.(jpg|png)$/, `/${size}x${size}bb.jpg`) : null;

/** One Apple result → the picker's item shape (same as the server's search results). Pure. */
export const itemFromApple = (r) => {
  if (!r) return null;
  const sub = (artist, date) => [artist, yearOf(date)].filter(Boolean).join(' · ');
  if (r.wrapperType === 'track' && r.kind === 'song') {
    return {
      kind: 'song',
      provider: 'itunes',
      providerId: String(r.trackId),
      title: r.trackName,
      subtitle: sub(r.artistName, r.releaseDate),
      year: yearOf(r.releaseDate),
      thumbUrl: artwork(r.artworkUrl100),
      verified: true,
    };
  }
  if (r.wrapperType === 'collection') {
    return {
      kind: 'album',
      provider: 'itunes',
      providerId: String(r.collectionId),
      title: String(r.collectionName || '').replace(/ - (Single|EP)$/, ''),
      subtitle: sub(r.artistName, r.releaseDate),
      year: yearOf(r.releaseDate),
      thumbUrl: artwork(r.artworkUrl100),
      verified: true,
    };
  }
  if (r.wrapperType === 'artist') {
    return {
      kind: 'artist',
      provider: 'itunes',
      providerId: String(r.artistId),
      title: r.artistName,
      subtitle: r.primaryGenreName || '',
      thumbUrl: null,
      verified: true,
    };
  }
  return null;
};

/** Apple's results often repeat one song (remixes aside): keep the first of each title+artist. */
const distinct = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.kind}|${item.title.toLowerCase()}|${item.subtitle.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// ── the guard ───────────────────────────────────────────────────────────────
const state = { calls: [], restUntil: 0, answers: new Map(), inFlight: new Map() };
const now = () => Date.now();

/** For tests. */
export const __resetItunes = () => {
  state.calls = [];
  state.restUntil = 0;
  state.answers.clear();
  state.inFlight.clear();
};

/** Can a call be made right now without risking Apple's limit? */
export const itunesReady = () => {
  const t = now();
  state.calls = state.calls.filter((at) => t - at < 60_000);
  return t >= state.restUntil && state.calls.length < MAX_PER_MINUTE;
};

const fail = (code) => Object.assign(new Error(code), { code });

/**
 * Search Apple's India store. Throws { code: 'ITUNES_UNAVAILABLE' } (refused, failed or resting)
 * or { code: 'ITUNES_BUSY' } (this minute's allowance used); the picker falls back either way.
 */
export const searchItunes = async (kind, q, { fetchImpl = fetch } = {}) => {
  const entity = ENTITY[kind];
  const term = String(q || '').trim();
  if (!entity || term.length < 2) return [];
  const key = `${kind}|${term.toLowerCase()}`;
  if (state.answers.has(key)) return state.answers.get(key);
  if (state.inFlight.has(key)) return state.inFlight.get(key);
  if (now() < state.restUntil) throw fail('ITUNES_UNAVAILABLE');
  if (!itunesReady()) throw fail('ITUNES_BUSY');

  state.calls.push(now());
  const url = `${SEARCH}?${new URLSearchParams({ term, entity, country: 'IN', limit: '15' })}`;
  const request = (async () => {
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw fail(`HTTP_${res.status}`);
      const data = await res.json();
      const items = distinct((data.results || []).map(itemFromApple).filter(Boolean)).slice(0, 10);
      state.answers.set(key, items);
      if (state.answers.size > KEEP) state.answers.delete(state.answers.keys().next().value);
      return items;
    } catch {
      state.restUntil = now() + REST_MS; // refused, failed or slow: rest a minute
      throw fail('ITUNES_UNAVAILABLE');
    } finally {
      state.inFlight.delete(key);
    }
  })();
  state.inFlight.set(key, request);
  return request;
};

/** "Listen on Apple Music": Apple asks that its catalogue lead back to it. */
export const appleMusicUrl = (item) => {
  if (item?.provider !== 'itunes') return null;
  const path = { song: 'song', album: 'album', artist: 'artist' }[item.kind];
  return path ? `https://music.apple.com/in/${path}/${item.providerId}` : null;
};
