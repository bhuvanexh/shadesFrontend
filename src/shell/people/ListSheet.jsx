import { Link } from 'react-router-dom';
import PeopleList from './PeopleList';

const TABS = [
  { id: 'view', label: 'In view' },
  { id: 'near', label: 'Near me' },
];

/**
 * The "☰ here" list (Phase 10, owner): everyone in the map view when it was opened, or everyone
 * by distance from your own dot. Rows follow the shade chip like the area sheet.
 */
const ListSheet = ({ tab, onTab, viewPeople, nearPeople, shade, onOpenPerson, claim, search }) => {
  const near = tab === 'near';
  const people = near ? nearPeople || [] : viewPeople;
  return (
    <div className="area-sheet">
      <header className="area-sheet-head">
        <h2 className="font-display text-2xl leading-tight">
          {near ? 'Near you' : 'In this view'}
        </h2>
        <p className="text-sm text-slate-500">
          {near && !nearPeople
            ? 'Sorted by distance from your dot'
            : `${people.length} ${people.length === 1 ? 'person' : 'people'}${
                near ? ', nearest first' : ''
              }`}
        </p>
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
      {near && !nearPeople ? (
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
          key={tab}
          people={people}
          shade={shade}
          onOpenPerson={onOpenPerson}
          label={near ? 'People near you' : 'People in this view'}
          empty={near ? 'No one else has a dot yet.' : 'No dots in this view. Zoom out a little.'}
          className="has-tabs"
        />
      )}
    </div>
  );
};

export default ListSheet;
