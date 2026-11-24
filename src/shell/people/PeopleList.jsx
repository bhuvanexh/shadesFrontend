import { useEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { BookOpen, Clapperboard, Music } from 'lucide-react';
import Avatar from '../../components/data-display/Avatar';
import { SHADE_ORDER } from '../../map/people/config';
import {
  LIST_LABEL,
  PICKS_CHUNK,
  chunksFor,
  distanceText,
  rotationIndex,
  rowLists,
} from '../../map/people/list';
import { usePeoplePicks } from '../../api/people';

const SHADE_ICON = { music: Music, film: Clapperboard, books: BookOpen };
const ROW_HEIGHT = 64;
const ROTATE_MS = 3500;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * One shared tick for every row, like the globe's taste labels: steps every 3.5 s, skips while
 * the tab is hidden, never runs with reduced motion (rows stay on their first list).
 */
const useRotation = (enabled) => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return undefined;
    const id = window.setInterval(() => {
      if (!document.hidden) setTick((t) => t + 1);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [enabled]);
  return tick;
};

/** "All": the #1 of every shade on one line, each with its shade icon. */
const AllItems = ({ person }) => {
  const tops = SHADE_ORDER.map((s) => person.tops[s] && { s, ...person.tops[s] }).filter(Boolean);
  return (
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
  );
};

/**
 * One shade (owner, Phase 10): a single line, one list at a time, "ALBUMS Blonde, Currents, In
 * Rainbows", rotating through the lists from a random start per person. Titles only.
 */
const ShadeLine = ({ person, shade, picks, tick }) => {
  const lists = rowLists(picks, shade);
  if (!lists.length) {
    // Picks still loading: the dot's own #1 item.
    const top = person.tops[shade];
    return top ? (
      <span className="people-pick">
        <span className="people-pick-kind">{LIST_LABEL[top.kind] || top.kind}</span>
        {top.title}
      </span>
    ) : (
      <span className="people-pick-skeleton" />
    );
  }
  const kind = lists[rotationIndex(person.id, tick, lists.length)];
  return (
    <span key={kind} className="people-pick is-rotating">
      <span className="people-pick-kind">{LIST_LABEL[kind]}</span>
      {picks[kind].join(', ')}
    </span>
  );
};

/**
 * A virtualised list of people (area sheet, In view, Near me). In "All" each row shows the #1 of
 * every shade; with a shade chip on, it shows that shade only, one list at a time (Phase 10).
 */
const PeopleList = ({ people, shade, onOpenPerson, label, empty, className = '' }) => {
  const scrollRef = useRef(null);
  const virtualizer = useVirtualizer({
    count: people.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  });
  const tick = useRotation(shade !== 'all' && people.length > 0);

  const rows = virtualizer.getVirtualItems();
  const chunks =
    shade === 'all' || !rows.length
      ? []
      : chunksFor(rows[0].index, rows[rows.length - 1].index).map((c) =>
          people.slice(c * PICKS_CHUNK, (c + 1) * PICKS_CHUNK).map((p) => p.id),
        );
  const { picks } = usePeoplePicks(shade, chunks);

  if (!people.length) return <p className="people-list-empty">{empty}</p>;

  return (
    <div
      ref={scrollRef}
      className={`area-sheet-list ${className}`.trim()}
      role="list"
      aria-label={label}
    >
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {rows.map((row) => {
          const person = people[row.index];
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
                  {person.km !== undefined && (
                    <span className="area-row-km"> · {distanceText(person.km)}</span>
                  )}
                </span>
                {shade === 'all' ? (
                  <AllItems person={person} />
                ) : (
                  <ShadeLine person={person} shade={shade} picks={picks[person.id]} tick={tick} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PeopleList;
