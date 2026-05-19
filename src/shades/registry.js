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
    LinkInput: Music.MusicLinkInput,
    Card: Music.MusicCard,
    hasExternalLink: true,
    externalLinkLabel: 'Spotify playlist URL',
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
    hasExternalLink: true,
    externalLinkLabel: 'Letterboxd username',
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
    hasExternalLink: true,
    externalLinkLabel: 'Goodreads RSS URL',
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
