import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import CatalogueTabs from '../../components/events/CatalogueTabs';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { useGroups } from '../../api/groups';
import { dayKey, dayLabel } from '../../events/time';
import { popularOrder } from '../../events/popular';
import { useEventsShell } from '../../shell/events/EventsContext';
import VOICE from '../../theme/voice';

/**
 * Every organising group (Phase 26, owner): the Catalogue's Groups tab. Groups with plans coming up
 * come first ("Hosting now": the ones people are going to on top, the rest in a random order that
 * stays put while the panel is open), then the quiet ones. Categories are the kinds of plan a group
 * hosts (Books, Sports…), picked from the groups themselves.
 */
const meta = (g) => {
  const bits = [];
  if (g.upcoming) bits.push(`${g.upcoming} upcoming`);
  if (g.going) bits.push(`${g.going} going`);
  if (g.next) bits.push(`next ${dayLabel(dayKey(new Date(g.next)))}`);
  return bits.join(' · ');
};

const GroupRow = ({ group, index, onOpen }) => (
  <button
    type="button"
    className="group-row"
    style={{ '--i': Math.min(index, 12) }}
    onClick={() => onOpen(group)}
  >
    <span className="group-row-emoji" style={{ background: group.color }} aria-hidden="true">
      {group.emoji}
    </span>
    <span className="group-row-body">
      <span className="group-row-name">{group.name}</span>
      {group.description && <span className="group-row-about">{group.description}</span>}
      <span className="group-row-meta">
        {meta(group) || 'No plans right now'}
        {group.types.length > 0 && (
          <span className="group-row-kinds">
            {group.types.slice(0, 3).map((t) => (
              <span key={t._id} className="group-row-kind">
                {t.emoji} {t.name}
              </span>
            ))}
          </span>
        )}
      </span>
    </span>
  </button>
);

const GroupsList = () => {
  const ctx = useEventsShell();
  const navigate = useNavigate();
  const groups = useGroups();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState(null); // an event type id, or null for every kind
  const seed = useRef(Math.floor(Math.random() * 2 ** 31)).current;
  const q = query.trim().toLowerCase();

  const all = useMemo(() => groups.data || [], [groups.data]);

  // The kinds on offer, the most common first.
  const kinds = useMemo(() => {
    const counts = new Map();
    for (const g of all)
      for (const t of g.types) {
        const entry = counts.get(t._id) || { ...t, n: 0 };
        entry.n += 1;
        counts.set(t._id, entry);
      }
    return [...counts.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  }, [all]);

  const shown = useMemo(
    () =>
      all.filter(
        (g) =>
          (!kind || g.types.some((t) => t._id === kind)) &&
          (!q || `${g.name} ${g.description}`.toLowerCase().includes(q)),
      ),
    [all, kind, q],
  );
  const hosting = useMemo(
    () =>
      popularOrder(
        shown.filter((g) => g.upcoming > 0),
        { count: (g) => g.going, id: (g) => g.slug, seed, tie: (a, b) => b.upcoming - a.upcoming },
      ),
    [shown, seed],
  );
  const quiet = useMemo(
    () =>
      popularOrder(
        shown.filter((g) => !g.upcoming),
        { count: () => 0, id: (g) => g.slug, seed },
      ),
    [shown, seed],
  );

  const open = (g) =>
    navigate({ pathname: `/g/${g.slug}`, search: ctx.search }, { state: { backTo: 'plans' } });
  const selectTab = (id) => {
    if (id === 'groups') return;
    navigate(
      id === 'near'
        ? { pathname: '/plans', search: `${ctx.search}${ctx.search ? '&' : '?'}tab=near` }
        : { pathname: '/plans', search: ctx.search },
    );
  };
  const filtered = Boolean(kind || q);

  return (
    <div className="panel-page plans groups-list">
      <header className="plans-head">
        <div className="plans-title-block">
          <p className="ph-kicker" style={{ '--ph-accent': 'var(--noir-events)' }}>
            <span className="ph-kana">{VOICE.catalogue.kana}</span>
            <span>{VOICE.catalogue.kicker}</span>
          </p>
          <h1 className="plans-title">{VOICE.catalogue.title}</h1>
        </div>
        <CatalogueTabs active="groups" onSelect={selectTab} />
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
          placeholder="Search groups"
          aria-label="Search groups"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            className="people-search-clear"
            aria-label="Clear the search"
            onClick={() => setQuery('')}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {kinds.length > 0 && (
        <div className="plans-chips groups-kinds" role="group" aria-label="Kind of group">
          <button
            type="button"
            className="plans-chip"
            aria-pressed={!kind}
            onClick={() => setKind(null)}
          >
            All
          </button>
          {kinds.map((t) => (
            <button
              key={t._id}
              type="button"
              className="plans-chip"
              aria-pressed={kind === t._id}
              onClick={() => setKind(kind === t._id ? null : t._id)}
            >
              {t.emoji} {t.name}
            </button>
          ))}
        </div>
      )}

      {groups.isPending ? (
        <PanelSkeleton rows={5} label="Loading groups" />
      ) : groups.isError ? (
        <div className="plans-empty">
          <p>Groups couldn’t load. Check your connection.</p>
          <button type="button" className="plans-clear" onClick={() => groups.refetch()}>
            Try again
          </button>
        </div>
      ) : !all.length ? (
        <div className="plans-empty">
          <p>No groups yet. They show up here as soon as a host is added.</p>
        </div>
      ) : !shown.length ? (
        <div className="plans-empty">
          <p>{q ? `No group matches “${query.trim()}”.` : 'No group of that kind yet.'}</p>
          {filtered && (
            <button
              type="button"
              className="plans-clear"
              onClick={() => {
                setQuery('');
                setKind(null);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          {hosting.length > 0 && (
            <section className="plans-section" aria-labelledby="groups-hosting">
              <h2 id="groups-hosting" className="plans-h2">
                Hosting now · {hosting.length}
              </h2>
              <div className="groups-rows">
                {hosting.map((g, i) => (
                  <GroupRow key={g.slug} group={g} index={i} onOpen={open} />
                ))}
              </div>
            </section>
          )}
          {quiet.length > 0 && (
            <section className="plans-section" aria-labelledby="groups-quiet">
              <h2 id="groups-quiet" className="plans-h2">
                No plans right now · {quiet.length}
              </h2>
              <div className="groups-rows">
                {quiet.map((g, i) => (
                  <GroupRow key={g.slug} group={g} index={i} onOpen={open} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default GroupsList;
