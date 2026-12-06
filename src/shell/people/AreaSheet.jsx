import { useMemo, useState } from 'react';
import { BookOpen, Clapperboard, Music } from 'lucide-react';
import PeopleList from './PeopleList';
import '../../components/shades/shades.css';
import PeopleSearch from './PeopleSearch';
import { filterByName, normalizeQuery } from '../../map/people/list';
import VOICE from '../../theme/voice';

/**
 * Tapping a taste label (spec §7.2): the people in that area, as a virtualised list (an area can
 * hold hundreds), best match first for viewers who can see matches (spec §7.2). With a shade chip
 * on, rows show that shade in detail (Phase 10).
 */
const SHADE_ICON = { music: Music, film: Clapperboard, books: BookOpen };
// The area's picks shown as chips (Phase 37): its most distinctive ones, as on the taste label.
const AREA_PICKS = 3;

const AreaSheet = ({ area, people, shade, onOpenPerson, onOpenItem }) => {
  const [query, setQuery] = useState('');
  const searching = Boolean(normalizeQuery(query));
  const shown = useMemo(() => filterByName(people, query), [people, query]);

  if (!area) return <p className="text-sm text-slate-500">This area has no dots right now.</p>;

  return (
    <div className="area-sheet">
      <header className="area-sheet-head">
        <p className="ph-kicker">
          <span className="ph-kana">{VOICE.area.kana}</span>
          <span>{VOICE.area.kicker}</span>
        </p>
        <h2 className="font-display text-2xl leading-tight">{area.locality}</h2>
        <p className="text-sm text-slate-500">
          {searching
            ? `${shown.length} of ${people.length}`
            : `${people.length} ${people.length === 1 ? 'person' : 'people'} here`}
        </p>
        {area.items.length > 0 && (
          <div className="area-loves" aria-label={`What ${area.locality} loves`}>
            <span className="area-loves-label">loves</span>
            {area.items.slice(0, AREA_PICKS).map((item) => {
              const Icon = SHADE_ICON[item.shade] || Music;
              const content = (
                <>
                  <Icon size={13} aria-hidden="true" />
                  <span>{item.title}</span>
                </>
              );
              // Each chip opens who picked it (the stats panel's item view).
              return item.id && onOpenItem ? (
                <button
                  key={item.id}
                  type="button"
                  className={`area-love shade-accent--${item.shade}`}
                  onClick={() => onOpenItem(item.id)}
                >
                  {content}
                </button>
              ) : (
                <span key={item.title} className={`area-love shade-accent--${item.shade}`}>
                  {content}
                </span>
              );
            })}
          </div>
        )}
      </header>
      <PeopleSearch value={query} onChange={setQuery} />
      <PeopleList
        key={query}
        className={area.items.length ? 'has-picks' : ''}
        people={shown}
        shade={shade}
        onOpenPerson={onOpenPerson}
        label={`People in ${area.locality}`}
        empty={
          searching ? `No one called “${query.trim()}” here.` : 'This area has no dots right now.'
        }
      />
    </div>
  );
};

export default AreaSheet;
