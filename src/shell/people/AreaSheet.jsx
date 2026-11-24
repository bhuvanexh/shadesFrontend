import PeopleList from './PeopleList';

/**
 * Tapping a taste label (spec §7.2): the people in that area, as a virtualised list (an area can
 * hold hundreds), best match first for viewers who can see matches (spec §7.2). With a shade chip
 * on, rows show that shade in detail (Phase 10).
 */
const AreaSheet = ({ area, people, shade, onOpenPerson }) => {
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
      <PeopleList
        people={people}
        shade={shade}
        onOpenPerson={onOpenPerson}
        label={`People in ${area.locality}`}
        empty="This area has no dots right now."
      />
    </div>
  );
};

export default AreaSheet;
