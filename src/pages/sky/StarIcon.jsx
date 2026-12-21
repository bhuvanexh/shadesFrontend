import { BookOpen, Clapperboard, Disc3, MessageCircle, Music } from 'lucide-react';
const icons = { film: Clapperboard, song: Music, album: Disc3, book: BookOpen };
export default function StarIcon({ kind, size = 18 }) {
  const Icon = icons[kind] || MessageCircle;
  return <Icon size={size} aria-hidden="true" />;
}
