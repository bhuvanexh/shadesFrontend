import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LocateFixed, Plus, Search, X } from 'lucide-react';
import EventRow from '../../components/events/EventRow';
import TimeScrubber from '../../components/map-ui/TimeScrubber';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { useEventsShell } from '../../shell/events/EventsContext';
import { useGroups } from '../../api/groups';
import { useEvents } from '../../api/events';
import { WINDOWS, WINDOW_LABELS } from '../../events/time';
import { byDistance } from '../../events/nearby';
import { venueLine } from '../../events/format';

const PRICES = [
  { id: null, label: 'Any price' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
];
const SORTS = { soon: 'Soonest', popular: 'Popular', near: 'Nearest' };

const matches = (event, q) => {
  if (!q) return true;
  const hay = [event.title, venueLine(event), event.group?.name, event.type?.name]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
};

/**
 * Plans (Phase 11, owner): every filter for the events globe in one panel, the list of what
 * matches, what's popular this week, and the groups that keep hosting. Filters here are the
 * globe's filters (they live in the URL); search and sort only change this list.
 */
const Browse = () => {
  const ctx = useEventsShell();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const [tab, setTab] = useState(params.get('tab') === 'near' ? 'near' : 'all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(params.get('tab') === 'near' ? 'near' : 'soon');
  const groups = useGroups();
  const week = useEvents('week');
  const q = query.trim().toLowerCase();
  const near = tab === 'near';
  const coords = ctx.geo.coords;

  const list = useMemo(() => {
    let items = ctx.events.filter((e) => matches(e, q));
    if (coords) items = byDistance(items, coords);
    if (near || sort === 'near') return coords ? items : [];
    if (sort === 'popular')
      return [...items].sort((a, b) => (b.interestCount || 0) - (a.interestCount || 0));
    return [...items].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  }, [ctx.events, q, coords, near, sort]);

  const popular = useMemo(
    () =>
      (week.data || [])
        .filter((e) => (e.interestCount || 0) > 0 && new Date(e.endsAt) > ctx.now)
        .sort((a, b) => b.interestCount - a.interestCount)
        .slice(0, 3),
    [week.data, ctx.now],
  );
  const hosts = (groups.data || []).filter((g) => g.upcoming > 0).slice(0, 8);
  const showDiscovery = !near && !q && !ctx.filterCount;

  const open = (event) =>
    navigate(
      { pathname: `/e/${encodeURIComponent(event.id || event._id)}`, search: ctx.search },
      { state: { backTo: 'plans' } },
    );

  const toggleType = (id) =>
    ctx.setTypes(ctx.types.includes(id) ? ctx.types.filter((t) => t !== id) : [...ctx.types, id]);

  return (
    <div className="panel-page plans">
      <header className="plans-head">
        <h1 className="plans-title">Plans</h1>
        <p className="plans-sub">
          {ctx.loading
            ? 'Finding plans…'
            : `${ctx.events.length} ${ctx.events.length === 1 ? 'plan' : 'plans'} ${
                WINDOW_LABELS[ctx.when]?.toLowerCase() || ''
              } in Delhi NCR`}
        </p>
      </header>

      <div className="people-search plans-search">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.stopPropagation();
              setQuery('');
            }
          }}
          placeholder="Search plans, places, groups"
          aria-label="Search plans"
          maxLength={60}
        />
        {query && (
          <button
            type="button"
            className="people-search-clear"
            aria-label="Clear search"
            onClick={() => setQuery('')}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="list-tabs" role="tablist" aria-label="Which plans">
        {[
          ['all', 'All plans'],
          ['near', 'Near me'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className="list-tab"
            onClick={() => {
              setTab(id);
              if (id === 'near') {
                setSort('near');
                ctx.nearMe({ openList: false });
              } else if (sort === 'near') setSort('soon');
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="plans-filters" aria-label="Filters">
        <div className="plans-chips" role="group" aria-label="When">
          {WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              className="plans-chip"
              aria-pressed={ctx.when === w}
              onClick={() => ctx.setWhen(w)}
            >
              {WINDOW_LABELS[w]}
            </button>
          ))}
        </div>
        {ctx.typeOptions.length > 0 && (
          <div className="plans-chips" role="group" aria-label="Kind of plan">
            {ctx.typeOptions.map((t) => (
              <button
                key={t._id}
                type="button"
                className="plans-chip"
                aria-pressed={ctx.types.includes(String(t._id))}
                onClick={() => toggleType(String(t._id))}
              >
                <span aria-hidden="true">{t.emoji}</span> {t.name}
              </button>
            ))}
          </div>
        )}
        <div className="plans-chips" role="group" aria-label="Price">
          {PRICES.map((p) => (
            <button
              key={p.label}
              type="button"
              className="plans-chip"
              aria-pressed={ctx.price === p.id}
              onClick={() => ctx.setPrice(p.id)}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            className="plans-chip"
            aria-pressed={ctx.time.open}
            onClick={ctx.time.toggle}
          >
            ◷ At a time
          </button>
        </div>
        {ctx.time.open && <TimeScrubber {...ctx.time.scrubber} count={ctx.events.length} />}
        <div className="plans-row">
          {!near && (
            <label className="plans-sort">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS)
                  .filter(([id]) => id !== 'near' || coords)
                  .map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {ctx.filterCount > 0 && (
            <button type="button" className="plans-clear" onClick={ctx.clearFilters}>
              Clear filters ({ctx.filterCount})
            </button>
          )}
        </div>
      </section>

      {showDiscovery && popular.length > 0 && (
        <section className="plans-section" aria-labelledby="plans-popular">
          <h2 id="plans-popular" className="plans-h2">
            Popular this week
          </h2>
          {popular.map((e) => (
            <EventRow key={e._id} event={e} now={ctx.now} onOpen={open} />
          ))}
        </section>
      )}

      {showDiscovery && hosts.length > 0 && (
        <section className="plans-section" aria-labelledby="plans-groups">
          <h2 id="plans-groups" className="plans-h2">
            Groups that keep hosting
          </h2>
          <div className="plans-groups">
            {hosts.map((g) => (
              <button
                key={g.slug}
                type="button"
                className="plans-group"
                onClick={() =>
                  navigate(
                    { pathname: `/g/${g.slug}`, search: ctx.search },
                    { state: { backTo: 'plans' } },
                  )
                }
              >
                <span
                  className="plans-group-emoji"
                  style={{ background: g.color }}
                  aria-hidden="true"
                >
                  {g.emoji}
                </span>
                <span className="plans-group-name">{g.name}</span>
                <span className="plans-group-meta">
                  {g.upcoming} upcoming{g.going ? ` · ${g.going} going` : ''}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="plans-section" aria-labelledby="plans-list">
        <h2 id="plans-list" className="plans-h2">
          {near ? 'Nearest first' : q ? 'Matching plans' : 'All plans'}
        </h2>
        {near && !coords ? (
          <div className="plans-empty">
            <p>See what’s closest to you. Your location stays on your phone.</p>
            <button
              type="button"
              className="plans-locate"
              disabled={ctx.geo.loading}
              onClick={() => ctx.nearMe({ openList: false })}
            >
              <LocateFixed size={16} aria-hidden="true" />
              {ctx.geo.loading ? 'Finding you…' : 'Use my location'}
            </button>
            {ctx.geo.error && (
              <p className="plans-error" role="status">
                {ctx.geo.errorCode === 1
                  ? 'Location is blocked. Allow it in your browser’s site settings.'
                  : 'Location wasn’t available. Try again.'}
              </p>
            )}
          </div>
        ) : ctx.loading ? (
          <PanelSkeleton rows={4} label="Loading plans" />
        ) : list.length ? (
          list.map((e) => <EventRow key={e.id} event={e} now={ctx.now} onOpen={open} />)
        ) : (
          <div className="plans-empty">
            <p>
              {q
                ? `Nothing matches “${query.trim()}”.`
                : ctx.filterCount
                  ? 'No plans match these filters.'
                  : 'No plans in this window yet.'}
            </p>
            {ctx.filterCount > 0 && (
              <button type="button" className="plans-clear" onClick={ctx.clearFilters}>
                Clear filters
              </button>
            )}
            {ctx.when !== 'week' && (
              <button type="button" className="plans-clear" onClick={() => ctx.setWhen('week')}>
                Look at the next 7 days
              </button>
            )}
          </div>
        )}
      </section>

      {ctx.submissionsOn && (
        <button
          type="button"
          className="plans-add"
          onClick={() => navigate({ pathname: '/events/submit', search: ctx.search })}
        >
          <Plus size={16} aria-hidden="true" /> Add an event
        </button>
      )}
    </div>
  );
};

export default Browse;
