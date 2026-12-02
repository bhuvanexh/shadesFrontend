// The Catalogue's tabs (Phase 26): All plans, Near me and Groups share one header across the two
// panels; the Groups tab opens its own list (/plans/groups).
const TABS = [
  ['all', 'All plans'],
  ['near', 'Near me'],
  ['groups', 'Groups'],
];

const CatalogueTabs = ({ active, onSelect }) => (
  <div className="list-tabs" role="tablist" aria-label="Catalogue">
    {TABS.map(([id, label]) => (
      <button
        key={id}
        type="button"
        role="tab"
        aria-selected={active === id}
        className="list-tab"
        onClick={() => onSelect(id)}
      >
        {label}
      </button>
    ))}
  </div>
);

export default CatalogueTabs;
