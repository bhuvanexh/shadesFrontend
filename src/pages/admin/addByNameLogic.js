// Pure helpers for the admin "Add by name" screen (Phase 12d).

export const MAX_NAMES = 20;
export const NAME_MAX_LENGTH = 100;

export const KIND_OPTIONS = [
  ['song', 'Song'],
  ['album', 'Album'],
  ['artist', 'Artist'],
  ['film', 'Film'],
  ['book', 'Book'],
  ['director', 'Director'],
  ['author', 'Author'],
];

export const TIER_OPTIONS = [
  ['standard', 'Standard · 60 songs, 10 albums'],
  ['focus', 'Deep · 120 songs, 20 albums'],
  ['limited', 'Light · 20 songs, 5 albums'],
];

export const PROVIDER_LABEL = {
  itunes: 'Apple Music',
  musicbrainz: 'MusicBrainz',
  tmdb: 'TMDb',
  openlibrary: 'Open Library',
};

/**
 * The names typed or pasted, one per line: trimmed, single-spaced, blank lines and repeats (any
 * capitalisation) dropped, at most `max`. → { names, dropped } (`dropped` = past the maximum).
 */
export const parseNames = (text, max = MAX_NAMES) => {
  const seen = new Set();
  const names = [];
  let dropped = 0;
  for (const line of String(text || '').split(/\r?\n/)) {
    const name = line.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX_LENGTH);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    if (names.length < max) names.push(name);
    else dropped += 1;
  }
  return { names, dropped };
};

export const resultKey = (r) => `${r.provider}:${r.kind}:${r.providerId}`;

/** The result pre-selected for a name: the best match, which is first. null when none. */
export const defaultChoice = (results) => (results?.length ? resultKey(results[0]) : null);

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What happened when one result was added, in a short sentence. */
export const outcomeText = (out) => {
  if (!out.created) {
    return out.boosted > 0
      ? 'Already in the catalogue — lifted slightly'
      : 'Already in the catalogue';
  }
  const parts = [];
  if (out.counts?.songs != null && out.counts.songs > 0)
    parts.push(plural(out.counts.songs, 'song'));
  if (out.counts?.albums) parts.push(plural(out.counts.albums, 'album'));
  const people = (out.related || []).filter((r) => r.created).map((r) => r.item.title);
  if (people.length) parts.push(people.join(', '));
  return parts.length ? `Added, with ${parts.join(' and ')}` : 'Added';
};

/** Tally for the footer: { added, existing, failed, skipped }. */
export const summarize = (rows) => {
  const out = { added: 0, existing: 0, failed: 0, skipped: 0 };
  for (const row of rows) {
    if (row.outcome?.error) out.failed += 1;
    else if (row.outcome?.created) out.added += 1;
    else if (row.outcome) out.existing += 1;
    else if (row.choice == null) out.skipped += 1;
  }
  return out;
};

/** How many rows would be added now: a choice made and not done yet. */
export const pendingCount = (rows) =>
  rows.filter((r) => r.choice != null && (!r.outcome || r.outcome.error)).length;
