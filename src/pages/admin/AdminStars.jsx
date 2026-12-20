import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { starsApi } from '../../api/stars';

// Admin → Moderation → Shooting stars (Phase 43; fireflies in Phase 41). Stars aren't reviewed
// before they fly (owner), but an admin can hide one, and restore one that reports hid (3 phones
// hide it automatically). Stars are anonymous to everyone else; admins see the username if a
// signed-in person sent it.

const FILTERS = [
  ['', 'All'],
  ['true', 'Hidden'],
  ['false', 'In the sky'],
];
const when = (d) =>
  new Date(d).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

const AdminStars = () => {
  const qc = useQueryClient();
  const [hidden, setHidden] = useState('');
  const params = hidden ? { hidden } : {};
  const { data = [], isPending } = useQuery({
    queryKey: ['admin', 'stars', params],
    queryFn: () => starsApi.adminAll(params),
  });
  const toggle = async (s) => {
    try {
      await starsApi.adminHide(s.id, !s.hidden);
      qc.invalidateQueries({ queryKey: ['admin', 'stars'] });
      qc.invalidateQueries({ queryKey: ['stars'] });
      toast.success(s.hidden ? 'Back in the sky' : 'Hidden');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };
  return (
    <>
      <p className="admin-note">
        Anyone can send a shooting star; they aren’t reviewed first. Three reports from different
        phones hide one automatically. The newest 200 are listed.
      </p>
      <div className="admin-subtabs" role="group" aria-label="Show">
        {FILTERS.map(([id, label]) => (
          <button
            key={id || 'all'}
            type="button"
            className="admin-pill"
            aria-pressed={hidden === id}
            onClick={() => setHidden(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {isPending ? (
        <div className="admin-skeleton" />
      ) : !data.length ? (
        <p className="admin-empty">No stars here.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Line</th>
                <th>Sent by</th>
                <th>Catches</th>
                <th>Reports</th>
                <th>Sent</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id}>
                  <td>{s.title}</td>
                  <td>{s.line || '—'}</td>
                  <td>{s.username ? `@${s.username}` : 'visitor'}</td>
                  <td>{s.catches}</td>
                  <td>{s.reports}</td>
                  <td>{when(s.createdAt)}</td>
                  <td>
                    <button type="button" className="btn-secondary" onClick={() => toggle(s)}>
                      {s.hidden
                        ? s.hiddenReason === 'reports'
                          ? 'Restore (hid by reports)'
                          : 'Restore'
                        : 'Hide'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default AdminStars;
