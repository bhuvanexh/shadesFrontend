import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi } from '../../api/events';
import { dayKey, dayLabel, recurrenceLabel } from '../../events/time';
import { formatClock } from '../../events/scrub';

const when = (e) =>
  e.recurrence?.weekdays?.length
    ? `${recurrenceLabel(e.recurrence)} · ${formatClock(new Date(e.startsAt))}`
    : `${dayLabel(dayKey(e.startsAt))} · ${formatClock(new Date(e.startsAt))}`;

/** Every event as one row (a weekly event is one row), with filters (spec §14). */
const AdminEvents = ({ onEdit, onCreate }) => {
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ status: '', when: 'upcoming', q: '', origin: '' });
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
  const list = useQuery({
    queryKey: ['admin', 'events', params],
    queryFn: () => eventsApi.adminList(params),
    placeholderData: (prev) => prev,
  });
  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const act = async (fn, done) => {
    try {
      await fn();
      toast.success(done);
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['events'] });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };
  const items = list.data?.items || [];

  return (
    <section className="admin-card admin-wide">
      <div className="admin-row-head">
        <div>
          <p className="admin-kicker">EVENTS</p>
          <h2>All events</h2>
        </div>
        <button type="button" onClick={onCreate}>
          Add an event
        </button>
      </div>
      <div className="admin-filters">
        <label>
          Search
          <input value={filters.q} onChange={set('q')} placeholder="Title" />
        </label>
        <label>
          When
          <select value={filters.when} onChange={set('when')}>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
            <option value="all">All</option>
          </select>
        </label>
        <label>
          Status
          <select value={filters.status} onChange={set('status')}>
            <option value="">Any</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
        <label>
          From
          <select value={filters.origin} onChange={set('origin')}>
            <option value="">Anyone</option>
            <option value="admin">Admins</option>
            <option value="submission">Submissions</option>
            <option value="import">Imports</option>
            <option value="ai">AI drafts</option>
          </select>
        </label>
      </div>
      {list.isLoading ? (
        <p>Loading…</p>
      ) : items.length ? (
        <div className="admin-event-list">
          {items.map((item) => (
            <article key={item._id}>
              <div>
                <strong>{item.title}</strong>
                <span>
                  {item.type?.emoji} {item.type?.name} · {when(item)} · {item.venueName},{' '}
                  {item.area}
                </span>
                <span>
                  <em className={`admin-status admin-status--${item.status}`}>{item.status}</em>
                  {item.origin === 'submission' && item.submittedBy
                    ? ` · from @${item.submittedBy.username}`
                    : ''}
                </span>
              </div>
              <button type="button" onClick={() => onEdit(item._id)}>
                Edit
              </button>
              {item.status !== 'published' && item.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => act(() => eventsApi.publish(item._id), 'Published')}
                >
                  Publish
                </button>
              )}
              {item.status === 'published' && (
                <button
                  type="button"
                  className="admin-cancel"
                  onClick={() => act(() => eventsApi.cancel(item._id), 'Event cancelled')}
                >
                  Cancel
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p>No events match.</p>
      )}
      {list.data && list.data.total > items.length && (
        <p className="admin-note">
          Showing {items.length} of {list.data.total}. Narrow the filters to find more.
        </p>
      )}
    </section>
  );
};

export default AdminEvents;
