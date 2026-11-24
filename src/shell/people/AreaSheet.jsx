import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import Avatar from '../../components/data-display/Avatar';
import { BookOpen, Clapperboard, Music } from 'lucide-react';
import { SHADE_ORDER } from '../../map/people/config';

const SHADE_ICON = { music: Music, film: Clapperboard, books: BookOpen };

const ROW_HEIGHT = 64;

/**
 * Tapping a taste label (spec §7.2): the people in that area, as a virtualised list (an area can
 * hold hundreds), best match first for viewers who can see matches (spec §7.2).
 */
const AreaSheet = ({ area, people, onOpenPerson }) => {
  const scrollRef = useRef(null);
  const virtualizer = useVirtualizer({
    count: people.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });

  if (!area) return <p className="text-sm text-slate-500">This area has no dots right now.</p>;

  return (
    <div className="area-sheet">
      <header className="area-sheet-head">
        <h2 className="font-display text-2xl leading-tight">{area.locality}</h2>
        <p className="text-sm text-slate-500">
          {people.length} {people.length === 1 ? 'person' : 'people'} here
          {area.items[0] ? ` · loves ${area.items[0].title}` : ''}
        </p>
      </header>
      <div
        ref={scrollRef}
        className="area-sheet-list"
        role="list"
        aria-label={`People in ${area.locality}`}
      >
        <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
          {virtualizer.getVirtualItems().map((row) => {
            const person = people[row.index];
            const tops = SHADE_ORDER.map((s) => person.tops[s] && { s, ...person.tops[s] }).filter(
              Boolean,
            );
            return (
              <button
                key={person.id}
                type="button"
                role="listitem"
                className="area-row"
                style={{ transform: `translateY(${row.start}px)`, height: ROW_HEIGHT }}
                onClick={() => onOpenPerson(person)}
              >
                <Avatar avatarId={person.avatarId} username={person.username} size="md" />
                <span className="area-row-text">
                  <span className="area-row-name">
                    @{person.username}
                    {person.match !== undefined && (
                      <span className="area-row-match"> · {person.match}% match</span>
                    )}
                  </span>
                  <span className="area-row-items">
                    {tops.map((t) => {
                      const Icon = SHADE_ICON[t.s];
                      return (
                        <span key={t.s} className="area-row-item">
                          {Icon && <Icon size={12} aria-label={t.s} />}
                          {t.title}
                        </span>
                      );
                    })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AreaSheet;
