import * as Music from './music';
import * as Cinema from './cinema';
import * as Books from './books';
import * as Hobbies from './hobbies';
import * as Mood from './mood';

export const shadeRegistry = {
  music: {
    id: 'music',
    name: 'Music',
    icon: Music.MusicIcon,
    FillForm: Music.MusicFillForm,
    // Manual fill only — Spotify retired access to /v1/playlists/* for new
    // Client Credentials apps (Nov 2024 / Feb 2026). The fill form uses
    // Spotify's still-working search endpoint for the "Top artists"
    // autocomplete instead. See FRONTEND_ARCHITECTURE.md §9.
    Card: Music.MusicCard,
    hasExternalLink: false,
    aiMatchEnabled: true,
    accentColor: 'periwinkle',
  },
  cinema: {
    id: 'cinema',
    name: 'Cinema',
    icon: Cinema.CinemaIcon,
    FillForm: Cinema.CinemaFillForm,
    LinkInput: Cinema.CinemaLinkInput,
    Card: Cinema.CinemaCard,
    // Parked: Letterboxd import is hidden from the UI (docs/v3/DECISIONS.md).
    hasExternalLink: false,
    externalLinkLabel: 'Letterboxd username',
    linkInputField: 'username',
    aiMatchEnabled: true,
    accentColor: 'coral',
  },
  books: {
    id: 'books',
    name: 'Books',
    icon: Books.BooksIcon,
    FillForm: Books.BooksFillForm,
    LinkInput: Books.BooksLinkInput,
    Card: Books.BooksCard,
    // Parked: Goodreads import is hidden from the UI (docs/v3/DECISIONS.md).
    hasExternalLink: false,
    externalLinkLabel: 'Goodreads RSS URL',
    linkInputField: 'url',
    aiMatchEnabled: true,
    accentColor: 'sage',
  },
  hobbies: {
    id: 'hobbies',
    name: 'Hobbies & Travel',
    icon: Hobbies.HobbiesIcon,
    FillForm: Hobbies.HobbiesFillForm,
    Card: Hobbies.HobbiesCard,
    hasExternalLink: false,
    aiMatchEnabled: false,
    accentColor: 'sage',
  },
  mood: {
    id: 'mood',
    name: 'Mood',
    icon: Mood.MoodIcon,
    FillForm: Mood.MoodFillForm,
    Card: Mood.MoodCard,
    hasExternalLink: false,
    aiMatchEnabled: false,
    accentColor: 'coral',
  },
};

export const SHADE_IDS = Object.keys(shadeRegistry);
