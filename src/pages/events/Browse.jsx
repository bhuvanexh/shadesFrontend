import { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LocateFixed, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import EventRow from '../../components/events/EventRow';
import WhenMenu from '../../components/events/WhenMenu';
import TimeScrubber from '../../components/map-ui/TimeScrubber';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { useEventsShell } from '../../shell/events/EventsContext';
import { useGroups } from '../../api/groups';
import CatalogueTabs from '../../components/events/CatalogueTabs';
import { popularOrder } from '../../events/popular';
import { useEvents } from '../../api/events';
import { windowCounts } from '../../events/counts';
import { byDistance } from '../../events/nearby';
import { venueLine } from '../../events/format';
import { useSelector } from 'react-redux';
import VOICE from '../../theme/voice';

const PRICES = [
  { id: null, label: 'Any price' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
];
const SORTS = { popular: 'Popular', foryou: 'For you', soon: 'Soonest', near: 'Nearest' };
// "For you" (Phase 37): plans where people with your taste are going first (the server's `taste`
// count), then the Popular order. Only for people with a shade.

const matches = (event, q) => {
  if (!q) return true;
  const hay = [event.title, venueLine(event), event.group?.name, event.type?.name]
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
};

/**
 * Plans (Phase 11, owner): the filters for the events globe, and the list of what matches. The
 * top stays calm: a When pill with counts and one Filters button (kinds, price, a time) that
 * opens inline. Filters are the globe's filters (they live in the URL); search and sort only
 * change this list, which is most popular first by default.
 */
const Browse = () => {
  const ctx = useEventsShell();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const [tab, setTab] = useState(params.get('tab') === 'near' ? 'near' : 'all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(params.get('tab') === 'near' ? 'near' : 'popular');
  const [filtersOpen, setFiltersOpen] = useState(false);
  // One random seed per visit: the not-yet-popular plans and groups are shuffled once and stay put.
  const seed = useRef(Math.floor(Math.random() * 2 ** 31)).current;
  const groups = useGroups();
  const upcoming = useEvents('upcoming');
  const q = query.trim().toLowerCase();
  const near = tab === 'near';
  const coords = ctx.geo.coords;
  const hasShade = useSelector((s) => (s.auth.user?.unlockedShades?.length || 0) > 0);

  // "Today (18)": the five windows, following the kind and price filters.
  const counts = useMemo(
    () =>
      upcoming.data
        ? windowCounts(upcoming.data, { types: ctx.types, price: ctx.price, now: ctx.now })
        : null,
    [upcoming.data, ctx.types, ctx.price, ctx.now],
  );
  // What's inside the Filters section (the When pill shows its own choice).
  const inFilters = ctx.types.length + (ctx.price ? 1 : 0) + (ctx.time.open ? 1 : 0);

  const list = useMemo(() => {
    let items = ctx.events.filter((e) => matches(e, q));
    if (coords) items = byDistance(items, coords);
    if (near || sort === 'near') return coords ? items : [];
    const soonest = (a, b) => new Date(a.startsAt) - new Date(b.startsAt);
    // Popular (Phase 26, owner): plans people are going to first, the rest in a random order.
    const popular = () =>
      popularOrder(items, {
        count: (e) => e.interestCount || 0,
        id: (e) => e.id,
        seed,
        tie: soonest,
      });
    if (sort === 'popular') return popular();
    // Array sort is stable, so equal taste counts keep the Popular order.
    if (sort === 'foryou')
      return popular().sort((a, b) => (b.taste?.count || 0) - (a.taste?.count || 0));
    return [...items].sort(soonest);
  }, [ctx.events, q, coords, near, sort, seed]);

  const hosts = useMemo(
    () =>
      popularOrder(
        (groups.data || []).filter((g) => g.upcoming > 0),
        { count: (g) => g.going, id: (g) => g.slug, seed, tie: (a, b) => b.upcoming - a.upcoming },
      ).slice(0, 8),
    [groups.data, seed],
  );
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
        <div className="plans-title-block">
          <p className="ph-kicker" style={{ '--ph-accent': 'var(--noir-events)' }}>
            <span className="ph-kana">{VOICE.catalogue.kana}</span>
            <span>{VOICE.catalogue.kicker}</span>
          </p>
          <h1 className="plans-title">{VOICE.catalogue.title}</h1>
        </div>
        <CatalogueTabs
          active={tab}
          onSelect={(id) => {
            if (id === 'groups') {
              navigate({ pathname: '/plans/groups', search: ctx.search });
              return;
            }
            setTab(id);
            if (id === 'near') {
              setSort('near');
              ctx.nearMe({ openList: false });
            } else if (sort === 'near') setSort('popular');
          }}
        />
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

      <div className="plans-controls">
        <WhenMenu value={ctx.when} counts={counts} onChange={ctx.setWhen} />
        <button
          type="button"
          className={`plans-pill${inFilters ? ' is-on' : ''}`}
          aria-expanded={filtersOpen}
          aria-controls="plans-filters"
          onClick={() => setFiltersOpen((v) => !v)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          Filters
          {inFilters > 0 && <span className="plans-pill-badge">{inFilters}</span>}
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={`plans-pill-caret${filtersOpen ? ' is-open' : ''}`}
          />
        </button>
      </div>

      {filtersOpen && (
        <section id="plans-filters" className="plans-filters" aria-label="Filters">
          {ctx.typeOptions.length > 0 && (
            <div className="plans-filter-group">
              <h3 className="plans-h3">Kind of plan</h3>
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
            </div>
          )}
          <div className="plans-filter-group">
            <h3 className="plans-h3">Price</h3>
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
            </div>
          </div>
          <div className="plans-filter-group">
            <h3 className="plans-h3">Time of day</h3>
            <div className="plans-chips">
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
          </div>
          {ctx.filterCount > 0 && (
            <button type="button" className="plans-clear" onClick={ctx.clearFilters}>
              Clear filters ({ctx.filterCount})
            </button>
          )}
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
        <div className="plans-listhead">
          <h2 id="plans-list" className="plans-h2">
            {ctx.loading || (near && !coords)
              ? near
                ? 'Nearest first'
                : 'Catalogue'
              : `${list.length} ${list.length === 1 ? 'plan' : 'plans'}${near ? ' · nearest first' : ''}`}
          </h2>
          {!near && (
            <label className="plans-sort">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS)
                  .filter(([id]) => id !== 'near' || coords)
                  .filter(([id]) => id !== 'foryou' || hasShade)
                  .map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </div>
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
            {ctx.when !== 'upcoming' && (
              <button type="button" className="plans-clear" onClick={() => ctx.setWhen('upcoming')}>
                Show all upcoming plans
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
