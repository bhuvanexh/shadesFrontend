import { BookOpen, Clapperboard, Music } from 'lucide-react';
import { KIND_SHADE } from '../../map/people/data';

const SHADE_ICON = { music: Music, film: Clapperboard, books: BookOpen };
// The shade accents (cyan, pink, amber; spec §8), set inline so the card needs no extra CSS.
const ACCENT = {
  music: 'var(--noir-people)',
  film: 'var(--noir-live)',
  books: 'var(--noir-events)',
};

/**
 * "3 going also love Prateek Kuhad" (Phase 37): the viewer's pick the most goers share. The server
 * sends `taste` only to signed-in viewers with a shade, and only when someone going shares a pick.
 */
const TasteLine = ({ taste }) => {
  if (!taste?.count || !taste.item) return null;
  const shade = KIND_SHADE[taste.item.kind] || 'music';
  const Icon = SHADE_ICON[shade];
  return (
    <p className="ec-taste" style={{ '--shade-accent': ACCENT[shade] }}>
      <Icon size={14} aria-hidden="true" />
      <span>
        {taste.count} going also {taste.count === 1 ? 'loves' : 'love'}{' '}
        <strong>{taste.item.title}</strong>
      </span>
    </p>
  );
};

export default TasteLine;
