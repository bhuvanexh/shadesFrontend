import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PeopleList from './PeopleList';
import PeopleSearch from './PeopleSearch';
import { byPriority, filterByName, normalizeQuery } from '../../map/people/list';
import VOICE from '../../theme/voice';

const TABS = [
  { id: 'view', label: 'In view' },
  { id: 'near', label: 'Near me' },
];

/**
 * The "☰ here" list (Phase 10, owner): everyone in the map view when it was opened, or everyone
 * by distance from your own dot. Rows follow the shade chip like the area sheet. The search box
 * looks at everyone on the map (not just this view), so a person can be found from anywhere.
 */
const ListSheet = ({
  tab,
  onTab,
  viewPeople,
  nearPeople,
  everyone,
  selfId,
  shade,
  onOpenPerson,
  claim,
  search,
}) => {
  const [query, setQuery] = useState('');
  const searching = Boolean(normalizeQuery(query));
  const near = tab === 'near';
  const base = near ? nearPeople || [] : viewPeople;

  // Searching "In view" widens to everyone; "Near me" already holds everyone, nearest first.
  const people = useMemo(() => {
    if (!searching) return base;
    if (near) return filterByName(base, query);
    return filterByName(everyone, query).sort(byPriority(selfId));
  }, [searching, base, near, everyone, query, selfId]);

  const sub = searching
    ? `${people.length} ${people.length === 1 ? 'match' : 'matches'} in Delhi NCR`
    : near && !nearPeople
      ? 'Sorted by distance from your dot'
      : `${people.length} ${people.length === 1 ? 'person' : 'people'}${near ? ', nearest first' : ''}`;

  return (
    <div className="area-sheet">
      <header className="area-sheet-head">
        <p className="ph-kicker">
          <span className="ph-kana">{VOICE.list.kana}</span>
          <span>{VOICE.list.kicker}</span>
        </p>
        <h2 className="font-display text-2xl leading-tight">
          {searching ? 'search' : near ? 'near you' : 'in this view'}
        </h2>
        <p className="text-sm text-slate-500">{sub}</p>
      </header>
      <div className="list-tabs" role="tablist" aria-label="Which people">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className="list-tab"
            onClick={() => tab !== t.id && onTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <PeopleSearch value={query} onChange={setQuery} />
      {near && !nearPeople && !searching ? (
        <div className="people-list-empty">
          <p>Light your own dot to see who’s near you.</p>
          {claim && (
            <Link className="people-claim" to={{ pathname: claim.to, search }}>
              {claim.label}
            </Link>
          )}
        </div>
      ) : (
        <PeopleList
          key={`${tab}:${query}`}
          people={people}
          shade={shade}
          onOpenPerson={onOpenPerson}
          label={searching ? 'Search results' : near ? 'People near you' : 'People in this view'}
          empty={
            searching
              ? `No one called “${query.trim()}”.`
              : near
                ? 'No one else has a dot yet.'
                : 'No dots in this view. Zoom out a little.'
          }
          className="has-tabs has-search"
        />
      )}
    </div>
  );
};

export default ListSheet;
