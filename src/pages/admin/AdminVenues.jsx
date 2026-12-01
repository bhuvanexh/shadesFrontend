import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { venuesApi } from '../../api/events';
import { KIND_LABELS } from '../../events/venue';

const KINDS = Object.keys(KIND_LABELS);
const kindName = (k) => KIND_LABELS[k] || 'Other';
const errorOf = (err) => err?.response?.data?.message || 'That didn’t work';

/** Add a place that isn't listed: its Google Maps link gives the exact spot and the area. */
const AddPlace = ({ onAdded }) => {
  const [form, setForm] = useState({ name: '', kind: 'venue', address: '', url: '' });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const spot = await venuesApi.link(form.url.trim());
      const name = form.name.trim() || spot.name || '';
      if (name.length < 2) throw new Error('Add the place’s name');
      await venuesApi.create({
        name,
        kind: form.kind,
        address: form.address.trim(),
        lng: spot.lng,
        lat: spot.lat,
        ...(spot.areaKey ? { areaKey: spot.areaKey } : {}),
        source: 'link',
      });
      toast.success(`${name} added (${spot.area})`);
      setForm({ name: '', kind: form.kind, address: '', url: '' });
      onAdded();
    } catch (err) {
      toast.error(err?.response ? errorOf(err) : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="admin-add-place" onSubmit={add}>
      <h3 className="admin-subhead">Add a place</h3>
      <div className="admin-venue-fields">
        <input
          aria-label="Name"
          placeholder="Name (taken from the link if empty)"
          value={form.name}
          onChange={set('name')}
        />
        <select aria-label="Kind" value={form.kind} onChange={set('kind')}>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {kindName(k)}
            </option>
          ))}
        </select>
      </div>
      <input
        aria-label="Address"
        placeholder="Full address (optional)"
        value={form.address}
        onChange={set('address')}
      />
      <div className="admin-venue-fields">
        <input
          aria-label="Google Maps link"
          type="url"
          required
          placeholder="Google Maps link of the place"
          value={form.url}
          onChange={set('url')}
        />
        <button type="submit" disabled={busy || !form.url.trim()}>
          {busy ? 'Adding…' : 'Add'}
        </button>
      </div>
    </form>
  );
};

/**
 * The places library (spec §14; Phase 14): the seeded Delhi NCR places plus everything admins and
 * approved submissions added. Renaming or moving a place updates its upcoming events. Seeded places
 * are hidden rather than deleted, and the next seed leaves anything edited here alone.
 */
const AdminVenues = () => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);
  const [drafts, setDrafts] = useState({});
  const list = useQuery({
    queryKey: ['admin', 'venues', q, kind, page],
    queryFn: () => venuesApi.list({ ...(q ? { q } : {}), ...(kind ? { kind } : {}), page }),
    placeholderData: (prev) => prev,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'venues'] });
  const act = async (fn, msg) => {
    try {
      await fn();
      refresh();
      toast.success(msg);
    } catch (err) {
      toast.error(errorOf(err));
    }
  };
  const draft = (v) => drafts[v._id] || { name: v.name, kind: v.kind, url: '' };
  const setDraft = (v, patch) =>
    setDrafts((all) => ({ ...all, [v._id]: { ...draft(v), ...patch } }));
  const save = (v) =>
    act(async () => {
      const d = draft(v);
      const body = { name: d.name.trim(), kind: d.kind };
      if (d.url.trim()) {
        const spot = await venuesApi.link(d.url.trim());
        Object.assign(body, { lng: spot.lng, lat: spot.lat });
      }
      await venuesApi.update(v._id, body);
      setDrafts((all) => ({ ...all, [v._id]: undefined }));
    }, 'Place saved');

  const items = list.data?.items || [];
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">LIBRARY</p>
      <h2>Places</h2>
      <p>
        Delhi NCR venues, malls, metro stations and landmarks people pick when adding an event. To
        fix a wrong spot, paste the place’s Google Maps link and save. Hidden places don’t show up
        in search.
      </p>
      <AddPlace onAdded={refresh} />
      <div className="admin-filters">
        <label>
          Search
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Place name"
          />
        </label>
        <label>
          Kind
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {kindName(k)}
              </option>
            ))}
          </select>
        </label>
        <span>{list.data ? `${list.data.total} places` : ''}</span>
      </div>
      {items.length ? (
        <div className="admin-event-list">
          {items.map((v) => {
            const d = draft(v);
            return (
              <article key={v._id} className={v.hidden ? 'is-hidden' : undefined}>
                <div className="admin-venue-fields">
                  <input
                    aria-label="Place name"
                    value={d.name}
                    onChange={(e) => setDraft(v, { name: e.target.value })}
                  />
                  <select
                    aria-label="Kind"
                    value={d.kind}
                    onChange={(e) => setDraft(v, { kind: e.target.value })}
                  >
                    {KINDS.map((k) => (
                      <option key={k} value={k}>
                        {kindName(k)}
                      </option>
                    ))}
                  </select>
                  <span>
                    {v.area}
                    {v.hidden ? ' · hidden' : ''} · {v.events} event{v.events === 1 ? '' : 's'} ·{' '}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      check spot ↗
                    </a>
                  </span>
                </div>
                <input
                  aria-label="Google Maps link to fix the spot"
                  placeholder="Wrong spot? Paste its Google Maps link"
                  value={d.url}
                  onChange={(e) => setDraft(v, { url: e.target.value })}
                />
                <button type="button" onClick={() => save(v)}>
                  Save
                </button>
                <button
                  type="button"
                  className="admin-cancel"
                  onClick={() =>
                    act(
                      () => venuesApi.update(v._id, { hidden: !v.hidden }),
                      v.hidden ? 'Shown again' : 'Hidden',
                    )
                  }
                >
                  {v.hidden ? 'Show' : 'Hide'}
                </button>
                {!v.dataset && (
                  <button
                    type="button"
                    className="admin-cancel"
                    disabled={v.events > 0}
                    title={v.events > 0 ? 'Events use this place' : undefined}
                    onClick={() => act(() => venuesApi.remove(v._id), 'Place deleted')}
                  >
                    Delete
                  </button>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <p>{list.isLoading ? 'Loading…' : 'No places match.'}</p>
      )}
      {pages > 1 && (
        <div className="admin-pager">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            ← Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Next →
          </button>
        </div>
      )}
    </section>
  );
};

export default AdminVenues;
