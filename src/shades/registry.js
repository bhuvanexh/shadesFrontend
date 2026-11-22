// Shades v3 (spec §5.1), mirrored from backend/src/constants/shades.js. A shade is a set of
// ranked lists (up to 5 each, at least 1 item in total) of catalogue items.
import { BookOpen, Clapperboard, Music, Sparkles } from 'lucide-react';

export const LIST_MAX = 5;

export const shadeRegistry = {
  music: {
    id: 'music',
    name: 'Music',
    icon: Music,
    accentColor: 'periwinkle',
    lists: [
      {
        id: 'artists',
        kind: 'artist',
        label: 'Artists',
        singular: 'artist',
        placeholder: 'Search artists',
      },
      {
        id: 'albums',
        kind: 'album',
        label: 'Albums',
        singular: 'album',
        placeholder: 'Search albums',
        hint: 'Tip: add the artist, e.g. “Blonde Frank Ocean”.',
      },
      {
        id: 'songs',
        kind: 'song',
        label: 'Songs',
        singular: 'song',
        placeholder: 'Search songs',
        hint: 'Tip: add the artist, e.g. “Holocene Bon Iver”.',
      },
    ],
  },
  film: {
    id: 'film',
    name: 'Film',
    icon: Clapperboard,
    accentColor: 'coral',
    lists: [
      { id: 'films', kind: 'film', label: 'Films', singular: 'film', placeholder: 'Search films' },
      {
        id: 'directors',
        kind: 'director',
        label: 'Directors',
        singular: 'director',
        placeholder: 'Search directors',
      },
    ],
  },
  books: {
    id: 'books',
    name: 'Books',
    icon: BookOpen,
    accentColor: 'sage',
    lists: [
      { id: 'books', kind: 'book', label: 'Books', singular: 'book', placeholder: 'Search books' },
      {
        id: 'authors',
        kind: 'author',
        label: 'Authors',
        singular: 'author',
        placeholder: 'Search authors',
      },
    ],
  },
};

export const SHADE_IDS = Object.keys(shadeRegistry);

// "Other" is a placeholder card only (spec §5.1).
export const OTHER_SHADE = { id: 'other', name: 'Other', icon: Sparkles, comingSoon: true };

// Where each kind's data comes from, for attribution (spec §5.2).
export const PROVIDER_CREDIT = {
  musicbrainz: { name: 'MusicBrainz', url: 'https://musicbrainz.org' },
  tmdb: { name: 'TMDB', url: 'https://www.themoviedb.org' },
  openlibrary: { name: 'Open Library', url: 'https://openlibrary.org' },
};
export const PROVIDER_FOR_SHADE = { music: 'musicbrainz', film: 'tmdb', books: 'openlibrary' };
