import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { venuesApi } from '../../api/events';

/** The saved venues library (spec §14). New venues are added from the event editor. */
const AdminVenues = () => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [drafts, setDrafts] = useState({});
  const list = useQuery({
    queryKey: ['admin', 'venues', q],
    queryFn: () => venuesApi.list(q ? { q } : {}),
    placeholderData: (prev) => prev,
  });
  const act = async (fn, msg) => {
    try {
      await fn();
      qc.invalidateQueries({ queryKey: ['admin', 'venues'] });
      toast.success(msg);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };
  const items = list.data?.items || [];
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">LIBRARY</p>
      <h2>Saved venues</h2>
      <p>Places saved from the event editor. Renaming a venue updates its upcoming events.</p>
      <label className="admin-filters">
        Search
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Venue name" />
      </label>
      {items.length ? (
        <div className="admin-event-list">
          {items.map((v) => {
            const d = drafts[v._id] || v;
            return (
              <article key={v._id}>
                <div className="admin-venue-fields">
                  <input
                    aria-label="Venue name"
                    value={d.name}
                    onChange={(e) =>
                      setDrafts((all) => ({ ...all, [v._id]: { ...d, name: e.target.value } }))
                    }
                  />
                  <input
                    aria-label="Area"
                    value={d.area}
                    onChange={(e) =>
                      setDrafts((all) => ({ ...all, [v._id]: { ...d, area: e.target.value } }))
                    }
                  />
                  <span>
                    {v.events} event{v.events === 1 ? '' : 's'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    act(
                      () => venuesApi.update(v._id, { name: d.name, area: d.area }),
                      'Venue saved',
                    )
                  }
                >
                  Save
                </button>
                <button
                  type="button"
                  className="admin-cancel"
                  disabled={v.events > 0}
                  title={v.events > 0 ? 'Events use this venue' : undefined}
                  onClick={() => act(() => venuesApi.remove(v._id), 'Venue deleted')}
                >
                  Delete
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <p>{list.isLoading ? 'Loading…' : 'No saved venues yet.'}</p>
      )}
    </section>
  );
};

export default AdminVenues;
