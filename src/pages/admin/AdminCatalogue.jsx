import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi, errorText } from '../../api/admin';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import Cover from '../../components/shades/Cover';
import '../../components/shades/shades.css';
import AdminState from './AdminState';
import AdminAddByName from './AdminAddByName';

// Catalogue (spec §5.5, §14): the music index at a glance, typed items waiting for a match, and
// adding or boosting items (mainly Indian music, which the open data under-represents). Every
// action is checked and audit-logged on the server.

const SECTIONS = [
  ['overview', 'Overview'],
  ['matches', 'Possible matches'],
  ['add', 'Add by name'],
  ['tools', 'Paste a link & boost'],
];
const KINDS = [
  ['artist', 'Artist'],
  ['album', 'Album'],
  ['song', 'Song'],
];
const REVIEW_STATUS = [
  ['pending', 'Waiting'],
  ['auto-merged', 'Merged by the job'],
  ['merged', 'Merged by an admin'],
  ['dismissed', 'Dismissed'],
  ['undone', 'Undone'],
  ['', 'All'],
];
const JOB_LABEL = {
  import: ['Old import', 'The retired ListenBrainz import (archived; leave off).'],
  reconcile: ['Match typed items', 'Merges typed items with the real catalogue item (nightly).'],
  trending: ['Trending counts', 'Picks in the last 7 days (nightly).'],
  refresh: ['Listener refresh', 'Updates listener counts (weekly).'],
  charts: ['India chart', 'Apple’s most-played songs and albums in India (daily).'],
  core: [
    'Core artists',
    'Imports the listed artists from Apple’s catalogue; the full run is `npm run catalog:core`.',
  ],
  'core-refresh': ['New releases (core)', 'New singles and albums by the core artists (weekly).'],
  releases: ['New releases', 'Looks for releases in the last 14 days (weekly).'],
};
const REASON = {
  exact: 'Same title and artist',
  title: 'Same title',
  close: 'Close spelling',
  typo: 'Typo?',
};

const when = (d) =>
  d &&
  new Date(d).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
const number = (n) => Number(n || 0).toLocaleString('en-IN');
const mb = (n) => (n == null ? '—' : `${n.toFixed(0)} MB`);

const useAct = () => {
  const qc = useQueryClient();
  return async (fn, message) => {
    try {
      const out = await fn();
      qc.invalidateQueries({ queryKey: ['admin', 'catalog'] });
      if (message) toast.success(message);
      return out;
    } catch (err) {
      toast.error(errorText(err));
      return null;
    }
  };
};

/** A catalogue item as a row: cover (when it has one), title, who/when, and how popular. */
const ItemLine = ({ item, extra }) => (
  <span className="admin-cat-item">
    {item.thumbUrl ? <Cover url={item.thumbUrl} kind={item.kind} size={40} /> : null}
    <span className="admin-cat-item-text">
      <strong>{item.title}</strong>
      {item.subtitle ? <span>{item.subtitle}</span> : null}
      <small>
        {item.verified === false ? 'typed' : item.source || 'index'}
        {item.userCount ? ` · ${number(item.userCount)} on Shades` : ''}
        {item.popularity ? ` · ${number(item.popularity)} listeners` : ''}
        {extra ? ` · ${extra}` : ''}
      </small>
    </span>
  </span>
);

// ── Overview ─────────────────────────────────────────────────────────────────

const Stat = ({ label, value, note }) => (
  <div className="admin-cat-stat">
    <span>{label}</span>
    <strong>{value}</strong>
    {note ? <small>{note}</small> : null}
  </div>
);

const lastRunText = (run) => {
  if (!run) return 'Never run';
  const bits = Object.entries(run)
    .filter(([k, v]) => !/At$/.test(k) && v !== null && typeof v !== 'object')
    .slice(0, 5)
    .map(([k, v]) => `${k}: ${String(v)}`);
  return `${when(run.finishedAt || run.startedAt) || ''}${bits.length ? ` · ${bits.join(' · ')}` : ''}`;
};

const Overview = () => {
  const act = useAct();
  const status = useQuery({
    queryKey: ['admin', 'catalog', 'status'],
    queryFn: adminApi.catalogStatus,
    refetchInterval: 30_000,
  });
  const [confirm, setConfirm] = useState(null);
  const [running, setRunning] = useState(false);
  const s = status.data;
  const songs = s?.indexed?.song?.total || 0;
  const albums = s?.indexed?.album?.total || 0;
  const artists = s?.indexed?.artist?.total || 0;
  const typedTotal = Object.values(s?.typed || {}).reduce((n, t) => n + t.total, 0);
  const typedListed = Object.values(s?.typed || {}).reduce((n, t) => n + t.listed, 0);

  const run = async (job) => {
    setRunning(true);
    await act(() => adminApi.catalogRunJob(job), `${JOB_LABEL[job][0]} started`);
    setRunning(false);
    setConfirm(null);
  };

  return (
    <AdminState query={status} isEmpty={!s} empty="No catalogue data yet.">
      {s && (
        <>
          <div className="admin-cat-stats">
            <Stat
              label="In the music index"
              value={number(s.musicIndexed)}
              note={`target ${number(s.target)}`}
            />
            <Stat label="Songs" value={number(songs)} />
            <Stat label="Albums" value={number(albums)} />
            <Stat label="Artists" value={number(artists)} />
            <Stat
              label="Typed items"
              value={number(typedTotal)}
              note={`${number(typedListed)} in someone’s list`}
            />
            <Stat
              label="Waiting for a match"
              value={number(
                (s.reviews['match:pending'] || 0) + (s.reviews['duplicate:pending'] || 0),
              )}
              note="see Possible matches"
            />
            <Stat
              label="Artists still queued"
              value={number(s.workList?.pending)}
              note={`${number(s.workList?.done)} done`}
            />
            <Stat
              label="Storage"
              value={s.storage ? mb(s.storage.dataMb + s.storage.indexMb) : '—'}
              note={
                s.storage ? `${mb(s.storage.dataMb)} data · ${mb(s.storage.indexMb)} indexes` : ''
              }
            />
          </div>

          {s.unresolvedStarterNames?.length > 0 && (
            <p className="admin-note">
              Starter-list names MusicBrainz couldn’t match exactly:{' '}
              {s.unresolvedStarterNames.join(', ')}. Add them below with a MusicBrainz link.
            </p>
          )}

          <h3 className="admin-cat-h">Jobs</h3>
          <ul className="admin-cat-jobs" aria-label="Catalogue jobs">
            {Object.entries(JOB_LABEL).map(([job, [label, about]]) => {
              const state = s.jobs?.[job];
              return (
                <li key={job}>
                  <div className="admin-cat-job-text">
                    <strong>{label}</strong>
                    <small>{about}</small>
                    <span>
                      {state?.running ? (
                        <em className="admin-status">running now</em>
                      ) : (
                        lastRunText(state?.lastRun)
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={state?.running || running}
                    onClick={() => (job === 'import' ? setConfirm(job) : run(job))}
                  >
                    Run now
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="admin-note">
            {s.importEnabled
              ? 'The import runs by itself every 30 minutes until the target is reached.'
              : 'The scheduled import is off (CATALOG_IMPORT_ENABLED). Run it from here or from the command line.'}
          </p>
          <ConfirmDialog
            open={confirm === 'import'}
            title="Run the import now?"
            description="It fetches up to 25 artists with their albums and songs from ListenBrainz. The full import is run from the command line."
            confirmLabel="Run import"
            loading={running}
            onCancel={() => setConfirm(null)}
            onConfirm={() => run('import')}
          />
        </>
      )}
    </AdminState>
  );
};

// ── Possible matches ─────────────────────────────────────────────────────────

const Review = ({ review, act }) => {
  const [confirm, setConfirm] = useState(null); // { kind: 'merge', candidate } | { kind: 'undo' }
  const [working, setWorking] = useState(false);
  const pending = review.status === 'pending';
  const decided = review.status === 'merged' || review.status === 'auto-merged';

  const go = async () => {
    setWorking(true);
    if (confirm.kind === 'merge') {
      await act(() => adminApi.catalogMerge(review.id, confirm.candidate.id), 'Merged');
    } else {
      await act(() => adminApi.catalogUndo(review.id), 'Merge undone');
    }
    setWorking(false);
    setConfirm(null);
  };

  return (
    <article className="admin-cat-review">
      <header>
        <ItemLine item={review.typed || { title: '(removed)', kind: review.kind }} />
        <span className="admin-status">
          {review.type === 'duplicate' ? 'Possible duplicate' : review.status}
        </span>
      </header>

      {review.mergedTo && (
        <p className="admin-note">
          Merged into <strong>{review.mergedTo.title}</strong>
          {review.mergedTo.subtitle ? ` · ${review.mergedTo.subtitle}` : ''} on{' '}
          {when(review.decidedAt || review.updatedAt)}.
        </p>
      )}

      {pending && (
        <ul className="admin-cat-candidates" aria-label="Candidates">
          {review.candidates.map((c) => (
            <li key={c.id}>
              <ItemLine item={c.item} extra={REASON[c.reason] || c.reason} />
              <button type="button" onClick={() => setConfirm({ kind: 'merge', candidate: c })}>
                Merge into this
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="admin-inline">
        {pending && (
          <button
            type="button"
            onClick={() =>
              act(
                () => adminApi.catalogDismiss(review.id),
                'Dismissed. It won’t be suggested again.',
              )
            }
          >
            None of these
          </button>
        )}
        {decided && (
          <button type="button" onClick={() => setConfirm({ kind: 'undo' })}>
            Undo
          </button>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.kind === 'undo' ? 'Undo this merge?' : 'Merge these?'}
        description={
          confirm?.kind === 'undo'
            ? `People’s lists go back to “${review.typed?.title}”, and the nightly job won’t merge it again.`
            : `Everyone who typed “${review.typed?.title}” will have “${confirm?.candidate?.item?.title}” in their list instead, in the same place. Lists, counts and rarity update at once. You can undo it.`
        }
        confirmLabel={confirm?.kind === 'undo' ? 'Undo merge' : 'Merge'}
        loading={working}
        onCancel={() => setConfirm(null)}
        onConfirm={go}
      />
    </article>
  );
};

const Matches = () => {
  const act = useAct();
  const [status, setStatus] = useState('pending');
  const [type, setType] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const reviews = useQuery({
    queryKey: ['admin', 'catalog', 'reviews', status, type, kind, page],
    queryFn: () => adminApi.catalogReviews({ status, type, kind, page }),
    placeholderData: (prev) => prev,
  });
  const rows = reviews.data?.reviews || [];
  const pages = reviews.data
    ? Math.max(1, Math.ceil(reviews.data.total / reviews.data.pageSize))
    : 1;
  const reset = (set) => (e) => {
    set(e.target.value);
    setPage(1);
  };

  return (
    <>
      <p className="admin-note">
        Typed items the nightly job couldn’t match with confidence. Merging moves everyone’s picks
        to the real item; every merge can be undone.
      </p>
      <div className="admin-filters">
        <label>
          Show
          <select value={status} onChange={reset(setStatus)}>
            {REVIEW_STATUS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Kind
          <select value={kind} onChange={reset(setKind)}>
            <option value="">Any</option>
            {KINDS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Type
          <select value={type} onChange={reset(setType)}>
            <option value="">Any</option>
            <option value="match">Match with a real item</option>
            <option value="duplicate">Duplicate typed items</option>
          </select>
        </label>
      </div>
      <AdminState
        query={reviews}
        isEmpty={!rows.length}
        empty="Nothing here. The nightly job has nothing it’s unsure about."
      >
        <div className="admin-cat-reviews">
          {rows.map((r) => (
            <Review key={r.id} review={r} act={act} />
          ))}
        </div>
        {pages > 1 && (
          <div className="admin-pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Newer
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Older
            </button>
          </div>
        )}
      </AdminState>
    </>
  );
};

// ── Add & boost ──────────────────────────────────────────────────────────────

const AddToIndex = ({ act }) => {
  const [ref, setRef] = useState('');
  const [kind, setKind] = useState('');
  const [added, setAdded] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const item = await act(
      () => adminApi.catalogAdd({ ref: ref.trim(), kind }),
      'Added to the index',
    );
    if (item) {
      setAdded(item);
      setRef('');
    }
  };
  return (
    <section aria-labelledby="cat-add">
      <h3 className="admin-cat-h" id="cat-add">
        Add to the index
      </h3>
      <p className="admin-note">
        Paste a MusicBrainz link for an artist, album (release group) or song (recording). An
        artist’s top albums and songs follow.
      </p>
      <form onSubmit={submit} className="admin-inline">
        <label>
          MusicBrainz link
          <input
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="https://musicbrainz.org/artist/…"
            required
            maxLength={300}
          />
        </label>
        <label>
          Kind (only for a bare id)
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">From the link</option>
            {KINDS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={!ref.trim()}>
          Add
        </button>
      </form>
      {added && (
        <p className="admin-note">
          Added: <ItemLine item={added} />
        </p>
      )}
    </section>
  );
};

const Boost = ({ act }) => {
  const [kind, setKind] = useState('song');
  const [q, setQ] = useState('');
  const [submitted, setSubmitted] = useState({ kind: 'song', q: '' });
  const items = useQuery({
    queryKey: ['admin', 'catalog', 'items', submitted.kind, submitted.q],
    queryFn: () => adminApi.catalogItems(submitted),
  });
  const rows = items.data || [];
  return (
    <section aria-labelledby="cat-boost">
      <h3 className="admin-cat-h" id="cat-boost">
        Boost an item
      </h3>
      <p className="admin-note">
        A boost lifts an item in search (×10 per step, up to 3), for music the open data
        under-represents. Leave the search empty to see what ranks highest now.
      </p>
      <form
        className="admin-inline"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted({ kind, q: q.trim() });
        }}
      >
        <label>
          Kind
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {KINDS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="a title or an artist"
            maxLength={100}
          />
        </label>
        <button type="submit">Find</button>
      </form>
      <AdminState query={items} isEmpty={!rows.length} empty="No items found.">
        <ul className="admin-cat-candidates">
          {rows.map((item) => (
            <li key={item.id}>
              <ItemLine item={item} extra={item.boost ? `boost ${item.boost}` : null} />
              <label className="admin-cat-boost">
                Boost
                <select
                  value={item.boost}
                  onChange={(e) =>
                    act(() => adminApi.catalogBoost(item.id, Number(e.target.value)), 'Boost saved')
                  }
                >
                  {[0, 1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </AdminState>
    </section>
  );
};

const Tools = () => {
  const act = useAct();
  return (
    <>
      <AddToIndex act={act} />
      <Boost act={act} />
    </>
  );
};

const AdminCatalogue = () => {
  const [section, setSection] = useState('overview');
  const waiting = useQuery({
    queryKey: ['admin', 'catalog', 'status'],
    queryFn: adminApi.catalogStatus,
    refetchInterval: 30_000,
  });
  const pendingCount =
    (waiting.data?.reviews?.['match:pending'] || 0) +
    (waiting.data?.reviews?.['duplicate:pending'] || 0);
  return (
    <section className="admin-card admin-wide" aria-labelledby="catalogue-title">
      <p className="admin-kicker">MUSIC</p>
      <h2 id="catalogue-title">Catalogue</h2>
      <p>
        What the catalogue holds, typed items waiting for a match, and adding songs, albums,
        artists, films and books by name.
      </p>
      <nav className="admin-tabs admin-cat-sections" aria-label="Catalogue sections">
        {SECTIONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={section === id ? 'page' : undefined}
            onClick={() => setSection(id)}
          >
            {label}
            {id === 'matches' && pendingCount > 0 ? (
              <span className="admin-badge" aria-label={`${pendingCount} waiting`}>
                {pendingCount}
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      {section === 'overview' && <Overview />}
      {section === 'matches' && <Matches />}
      {section === 'add' && <AdminAddByName />}
      {section === 'tools' && <Tools />}
    </section>
  );
};

export default AdminCatalogue;
